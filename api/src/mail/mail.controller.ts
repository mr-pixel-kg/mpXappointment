import { Controller, Get, Param, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, resolve } from 'path';
import * as Handlebars from 'handlebars';
import { Auth } from '@/modules/auth/decorators/auth.decorator';
import { AuthType } from '@/modules/auth/enums/auth-type.enum';

@Controller('mail')
@Auth(AuthType.None)
export class MailController {
  private getTemplates(dir: string, basePath: string = ''): string[] {
    const templates: string[] = [];
    const items = readdirSync(dir);

    items.forEach((item) => {
      const fullPath = join(dir, item);
      const stat = statSync(fullPath);

      if (stat.isDirectory()) {
        templates.push(...this.getTemplates(fullPath, join(basePath, item)));
      } else if (item.endsWith('.hbs')) {
        const templatePath = join(basePath, item.replace('.hbs', ''));
        templates.push(templatePath);
      }
    });

    return templates;
  }

  private renderTemplateList(req: Request, error?: string): string {
    const templatesDir = join(__dirname, 'templates', 'emails');
    const templates = this.getTemplates(templatesDir);

    const baseUrl = `${req.protocol}://${req.get('host')}${req.baseUrl}`;

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Email Template Preview</title>
          <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
          <meta http-equiv="Pragma" content="no-cache">
          <meta http-equiv="Expires" content="0">
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
              max-width: 800px;
              margin: 40px auto;
              padding: 20px;
              background: #f5f5f5;
            }
            h1 { color: #333; }
            ul {
              list-style: none;
              padding: 0;
            }
            li {
              background: white;
              margin: 8px 0;
              padding: 12px 16px;
              border-radius: 6px;
              box-shadow: 0 1px 3px rgba(0,0,0,0.1);
            }
            a {
              color: #0066cc;
              text-decoration: none;
              display: block;
            }
            a:hover { text-decoration: underline; }
            .count {
              color: #666;
              font-size: 14px;
              margin-top: 10px;
            }
            .error {
              background: #fee;
              border: 1px solid #fcc;
              color: #c33;
              padding: 12px 16px;
              border-radius: 6px;
              margin-bottom: 20px;
            }
          </style>
          <script>
            setInterval(() => location.reload(), 2000);
          </script>
        </head>
        <body>
          <h1>Available Email Templates</h1>
          ${error ? `<div class="error">${error}</div>` : ''}
          <div class="count">${templates.length} template(s) found</div>
          <ul>
            ${templates
              .sort()
              .map((template) => {
                const urlPath = template.replace(/\\/g, '/');
                return `<li><a href="${baseUrl}/mail/preview/emails/${urlPath}">${template}</a></li>`;
              })
              .join('')}
          </ul>
        </body>
      </html>
    `;
  }

  @Get('preview')
  listTemplates(@Req() req: Request, @Res() res: Response) {
    const html = this.renderTemplateList(req);
    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  }

  @Get('preview/*templatePath')
  previewTemplate(
    @Param('templatePath') templatePath: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const hbs = Handlebars.create();

      const layoutsDir = join(__dirname, 'templates', 'layouts');
      const files = readdirSync(layoutsDir);
      files.forEach((file) => {
        if (file.endsWith('.hbs')) {
          const name = file.replace('.hbs', '');
          const content = readFileSync(join(layoutsDir, file), 'utf-8');
          hbs.registerPartial(name, content);
        }
      });

      const normalizedPath = templatePath.replace(/,/g, '/');
      const templateFullPath = resolve(
        __dirname,
        'templates',
        `${normalizedPath}.hbs`,
      );

      const templateContent = readFileSync(templateFullPath, 'utf-8');
      const template = hbs.compile(templateContent);
      const html = template({});

      const wrappedHtml = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
            <meta http-equiv="Pragma" content="no-cache">
            <meta http-equiv="Expires" content="0">
            <script>setInterval(() => location.reload(), 2000);</script>
          </head>
          <body>${html}</body>
        </html>
      `;

      res.setHeader('Content-Type', 'text/html');
      res.send(wrappedHtml);
    } catch {
      const errorMessage = `Template not found: ${templatePath}`;
      const html = this.renderTemplateList(req, errorMessage);
      res.status(404);
      res.setHeader('Content-Type', 'text/html');
      res.send(html);
    }
  }
}
