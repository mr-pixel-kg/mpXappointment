import { Injectable, Logger } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import * as handlebars from 'handlebars';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as crypto from 'crypto';
import mailConfig from '@/config/mail.config';
import { IMailTemplate } from './interfaces/mail.interface';
import { MailAttachment } from './types/mail.types';

@Injectable()
export class MailTemplateService implements IMailTemplate {
  private readonly logger = new Logger(MailTemplateService.name);
  private readonly templateCache = new Map<
    string,
    handlebars.TemplateDelegate
  >();
  private readonly layoutCache = new Map<string, handlebars.TemplateDelegate>();
  private currentSubject: string = '';
  private currentAttachments: MailAttachment[] = [];
  private isPreviewMode: boolean = false;

  constructor(
    @Inject(mailConfig.KEY)
    private readonly mailConfiguration: ConfigType<typeof mailConfig>,
  ) {
    this.registerHelpers();
    void this.loadLayout();
  }

  async render(
    templateName: string,
    context: any,
    isPreviewMode = false,
  ): Promise<{
    html: string;
    text: string;
    subject: string;
    attachments: MailAttachment[];
  }> {
    try {
      this.currentSubject = '';
      this.currentAttachments = [];
      this.isPreviewMode = isPreviewMode;

      const templatePath = path.join(
        process.cwd(),
        this.mailConfiguration.template.dir,
        'emails',
        `${templateName}.hbs`,
      );

      let emailTemplate = this.mailConfiguration.template.caching
        ? this.templateCache.get(templateName)
        : null;

      if (!emailTemplate) {
        const templateContent = await fs.readFile(templatePath, 'utf-8');
        emailTemplate = handlebars.compile(templateContent);

        if (this.mailConfiguration.template.caching) {
          this.templateCache.set(templateName, emailTemplate);
        }
      }

      const enrichedContext = {
        ...context,
        timestamp: new Date(),
        year: new Date().getFullYear(),
        appName: context.appName || 'MpxAppointment',
        appUrl:
          context.appUrl || process.env.WEB_BASE_URL || 'http://localhost:3000',
        supportEmail: context.supportEmail || 'support@mpxappointment.app',
      };

      const emailBody = emailTemplate(enrichedContext);

      let layoutTemplate = this.mailConfiguration.template.caching
        ? this.layoutCache.get('card')
        : null;

      if (!layoutTemplate) {
        await this.loadLayout();
        layoutTemplate = this.layoutCache.get('card');
        if (!layoutTemplate) {
          throw new Error('Card layout template not found');
        }
      }

      const layoutContext = {
        ...enrichedContext,
        body: emailBody,
        subject: this.currentSubject,
      };

      const html = layoutTemplate(layoutContext);
      const text = this.stripHtml(html);
      const subject = this.currentSubject || 'Notification from MpxAppointment';

      if (this.currentAttachments.length > 0) {
        this.logger.debug(
          `Template ${templateName} generated ${this.currentAttachments.length} attachments: ${this.currentAttachments.map((a) => `${a.filename}`).join(', ')}`,
        );
      }

      if (isPreviewMode) {
        this.logger.debug(
          `Template ${templateName} rendered in PREVIEW mode - images embedded as data URLs`,
        );
      }

      return { html, text, subject, attachments: this.currentAttachments };
    } catch (error) {
      this.logger.error(`Failed to render template ${templateName}:`, error);
      throw new Error(`Template rendering failed: ${error.message}`);
    }
  }

  registerPartial(name: string, template: string): void {
    handlebars.registerPartial(name, template);
  }

  registerHelper(name: string, helper: handlebars.HelperDelegate): void {
    handlebars.registerHelper(name, helper);
  }

  private async loadLayout(): Promise<void> {
    try {
      const layoutPath = path.join(
        process.cwd(),
        this.mailConfiguration.template.dir,
        'layouts',
        'card.hbs',
      );
      const layoutContent = await fs.readFile(layoutPath, 'utf-8');
      const layoutTemplate = handlebars.compile(layoutContent);

      this.layoutCache.set('card', layoutTemplate);
      this.logger.debug('Card layout loaded successfully');
    } catch (error) {
      this.logger.error('Failed to load card layout:', error);
      throw new Error('Card layout is required for email rendering');
    }
  }

  private registerHelpers(): void {
    handlebars.registerHelper('setSubject', (subject: string, options: any) => {
      this.currentSubject = handlebars.compile(subject)(options.data.root);
      return '';
    });

    handlebars.registerHelper('formatDate', (date: Date, format?: string) => {
      if (!date) return 'Not specified';

      const dateObj = new Date(date);
      if (isNaN(dateObj.getTime())) return 'Invalid date';

      if (format === 'time') {
        return dateObj.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        });
      }

      return dateObj.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        ...(format === 'datetime' && {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    });

    handlebars.registerHelper('capitalize', (text: string) => {
      if (!text) return '';
      return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
    });

    handlebars.registerHelper(
      'helperMissing',
      function (this: any, ...args: any[]) {
        const options = args[args.length - 1];
        const name = options.name;
        return `<${name}>`;
      },
    );

    handlebars.registerHelper(
      'img',
      (src: string, alt?: string, options?: any) => {
        try {
          if (src.startsWith('http')) {
            const customStyle = options?.hash?.style || '';
            const defaultStyle =
              'max-width: 100%; height: auto; display: block; margin: 0 auto;';
            const finalStyle = customStyle || defaultStyle;

            return new handlebars.SafeString(
              `<img src="${src}" alt="${alt || ''}" class="email-image" style="${finalStyle}" />`,
            );
          }

          const normalizedSrc = src.replace(/^\//, '');
          const imagePath = path.join(
            process.cwd(),
            this.mailConfiguration.template.dir,
            'assets',
            normalizedSrc,
          );

          const filename = path.basename(normalizedSrc);

          let imageBuffer: Buffer;
          try {
            imageBuffer = require('fs').readFileSync(imagePath);
          } catch {
            this.logger.warn(`Image not found: ${imagePath}`);
            return new handlebars.SafeString(
              `<span style="color: #999; font-style: italic;">[Image: ${alt || filename} not found]</span>`,
            );
          }

          const ext = path.extname(filename).toLowerCase();
          const contentTypeMap: Record<string, string> = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.gif': 'image/gif',
            '.svg': 'image/svg+xml',
            '.webp': 'image/webp',
          };
          const contentType = contentTypeMap[ext] || 'application/octet-stream';

          const customStyle = options?.hash?.style || '';
          const defaultStyle =
            'max-width: 100%; height: auto; display: block; margin: 0 auto;';
          const finalStyle = customStyle || defaultStyle;

          if (this.isPreviewMode) {
            const base64Data = imageBuffer.toString('base64');
            const dataUrl = `data:${contentType};base64,${base64Data}`;

            return new handlebars.SafeString(
              `<img src="${dataUrl}" alt="${alt || ''}" class="email-image" style="${finalStyle}" />`,
            );
          } else {
            const uniqueFilename = `${crypto.randomUUID()}-${filename}`;

            this.currentAttachments.push({
              filename: uniqueFilename,
              content: imageBuffer,
              contentType,
              cid: uniqueFilename,
            });

            return new handlebars.SafeString(
              `<img src="cid:${uniqueFilename}" alt="${alt || ''}" class="email-image" style="${finalStyle}" />`,
            );
          }
        } catch (error) {
          this.logger.error('Error processing image:', error);
          return new handlebars.SafeString(
            `<span style="color: #999; font-style: italic;">[Image error: ${alt || src}]</span>`,
          );
        }
      },
    );
  }

  private stripHtml(html: string): string {
    return html
      .replace(/<style[^>]*>.*?<\/style>/gims, '')
      .replace(/<script[^>]*>.*?<\/script>/gims, '')
      .replace(/<[^>]+>/gm, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
}
