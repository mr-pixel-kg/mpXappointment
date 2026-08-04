import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { render } from '@react-email/render';
import { I18nService } from 'nestjs-i18n';
import { createElement } from 'react';
import type { ReactElement } from 'react';
import { IsNull, Repository } from 'typeorm';

import type { MailConfig } from '../../config/mail.config';
import { ActorType, EventTypes } from '../audit/constants/audit.constants';
import { AuditService } from '../audit/audit.service';
import type {
  TemplateConfig,
  TemplateVariables,
  VariableSchemaNode,
  VariableSchemaObject,
} from '../mail/interfaces/template-config.interface';
import { buildLegalInfo } from '../mail/interfaces/legal.interface';
import { DEFAULT_TEMPLATE_LANGUAGE } from '../mail/template-engine/template-engine.constants';
import { TemplateEngineService } from '../mail/template-engine/template-engine.service';
import { templateConfig as cancelledConfig } from '../mail/templates/AppointmentCancelledEmail';
import { templateConfig as confirmedConfig } from '../mail/templates/AppointmentConfirmedEmail';
import { templateConfig as createdConfig } from '../mail/templates/AppointmentCreatedEmail';
import { templateConfig as ownerConfig } from '../mail/templates/AppointmentOwnerNotificationEmail';
import type { MailTemplateResponseDto } from './dto/mail-template-response.dto';
import type { TemplatePreviewResponseDto } from './dto/template-preview-response.dto';
import type { TemplateValidationResponseDto } from './dto/template-validation-response.dto';
import type {
  TemplateVariableNodeDto,
  TemplateVariablesResponseDto,
} from './dto/template-variables-response.dto';
import type { UpsertMailTemplateDto } from './dto/upsert-mail-template.dto';
import { MailTemplate } from './entities/mail-template.entity';
import { MailTemplateType } from './enums/mail-template-type.enum';

const TEMPLATES: Record<MailTemplateType, TemplateConfig> = {
  [MailTemplateType.APPOINTMENT_CREATED]: createdConfig,
  [MailTemplateType.APPOINTMENT_CONFIRMED]: confirmedConfig,
  [MailTemplateType.APPOINTMENT_CANCELLED]: cancelledConfig,
  [MailTemplateType.APPOINTMENT_OWNER_NOTIFICATION]: ownerConfig,
};

const ACTIVE_TEMPLATE_CACHE_TTL_MS = 30_000;

interface CacheEntry {
  template: MailTemplate | null;
  expiresAt: number;
}

@Injectable()
export class MailTemplatesService {
  private readonly logger = new Logger(MailTemplatesService.name);
  private readonly activeTemplateCache = new Map<string, CacheEntry>();
  private readonly mailConfig: MailConfig;

  constructor(
    @InjectRepository(MailTemplate)
    private readonly repository: Repository<MailTemplate>,
    private readonly templateEngine: TemplateEngineService,
    private readonly auditService: AuditService,
    private readonly configService: ConfigService,
    private readonly i18n: I18nService,
  ) {
    this.mailConfig = this.configService.getOrThrow<MailConfig>('mail');
  }

  getConfig(templateType: MailTemplateType): TemplateConfig {
    const config = TEMPLATES[templateType];
    if (!config) throw new NotFoundException('Unknown mail template type');
    return config;
  }

  getDefaultBody(templateType: MailTemplateType): string {
    return this.getConfig(templateType).defaultBody;
  }

  async findAllByForm(organizationId: string, formId: string): Promise<MailTemplateResponseDto[]> {
    const templates = await this.repository.find({
      where: { organization: { id: organizationId }, form: { id: formId } },
      order: { templateType: 'ASC', language: 'ASC' },
    });

    return templates.map((template) => this.toResponse(template));
  }

  async findOne(
    organizationId: string,
    formId: string,
    templateType: MailTemplateType,
    language: string,
  ): Promise<MailTemplateResponseDto> {
    const config = this.getConfig(templateType);

    const template = await this.repository.findOne({
      where: { organization: { id: organizationId }, form: { id: formId }, templateType, language },
    });

    if (!template) {
      return {
        id: '',
        templateType,
        language,
        subjectTemplate: null,
        body: config.defaultBody,
        isActive: true,
        isDefault: true,
        createdAt: null,
        updatedAt: null,
      };
    }

    return this.toResponse(template);
  }

  async upsert(
    organizationId: string,
    formId: string,
    templateType: MailTemplateType,
    language: string,
    dto: UpsertMailTemplateDto,
    userId?: string,
  ): Promise<MailTemplateResponseDto> {
    this.getConfig(templateType);
    this.assertValid(dto.body, dto.subjectTemplate);

    const existing = await this.repository.findOne({
      where: { organization: { id: organizationId }, form: { id: formId }, templateType, language },
    });

    const template = this.repository.create({
      ...(existing ? { id: existing.id } : {}),
      organization: { id: organizationId },
      form: { id: formId },
      templateType,
      language,
      body: dto.body,
      subjectTemplate: dto.subjectTemplate ?? existing?.subjectTemplate ?? null,
      isActive: dto.isActive ?? existing?.isActive ?? true,
    });

    const saved = await this.repository.save(template);
    this.invalidateCache(organizationId, formId, templateType, language);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: existing ? EventTypes.MAIL_TEMPLATE.UPDATED : EventTypes.MAIL_TEMPLATE.CREATED,
      resourceType: 'mail_template',
      resourceId: saved.id,
      resourceName: `${templateType}:${language}`,
      metadata: { organizationId, formId, templateType, language, isActive: saved.isActive },
    });

    return this.toResponse(saved);
  }

  async delete(
    organizationId: string,
    formId: string,
    templateType: MailTemplateType,
    language: string,
    userId?: string,
  ): Promise<void> {
    const template = await this.repository.findOne({
      where: { organization: { id: organizationId }, form: { id: formId }, templateType, language },
    });

    if (!template) throw new NotFoundException('Mail template not found');

    await this.repository.remove(template);
    this.invalidateCache(organizationId, formId, templateType, language);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.MAIL_TEMPLATE.DELETED,
      resourceType: 'mail_template',
      resourceId: template.id,
      resourceName: `${templateType}:${language}`,
      metadata: { organizationId, formId, templateType, language },
    });
  }

  async findActiveTemplate(
    templateType: MailTemplateType,
    language: string,
    organizationId: string,
    formId?: string,
  ): Promise<MailTemplate | null> {
    const cacheKey = this.cacheKey(organizationId, formId ?? null, templateType, language);
    const cached = this.activeTemplateCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) return cached.template;

    let template: MailTemplate | null = null;

    if (formId) {
      template = await this.repository.findOne({
        where: {
          organization: { id: organizationId },
          form: { id: formId },
          templateType,
          language,
          isActive: true,
        },
      });
    }

    template ??= await this.repository.findOne({
      where: {
        organization: { id: organizationId },
        form: { id: IsNull() },
        templateType,
        language,
        isActive: true,
      },
    });

    this.activeTemplateCache.set(cacheKey, {
      template,
      expiresAt: Date.now() + ACTIVE_TEMPLATE_CACHE_TTL_MS,
    });

    return template;
  }

  async validateTemplate(
    templateType: MailTemplateType,
    body: string,
    subjectTemplate?: string,
  ): Promise<TemplateValidationResponseDto> {
    const variables = this.buildPreviewVariables(templateType);
    const bodyResult = await this.templateEngine.validateWithRender(body, variables);
    if (!bodyResult.valid) return bodyResult;

    if (!subjectTemplate) return { valid: true };

    return this.templateEngine.validateWithRender(subjectTemplate, variables);
  }

  async renderPreview(
    templateType: MailTemplateType,
    language: string,
    body: string,
    subjectTemplate?: string,
  ): Promise<TemplatePreviewResponseDto> {
    const config = this.getConfig(templateType);
    const translations = this.getPreviewTranslations(config, language);
    const dataProps = this.getPreviewData(config);
    const variables = config.buildVariables(translations, dataProps);

    const customBody = await this.templateEngine.render(body, variables);

    const element = createElement(config.component, {
      translations,
      data: dataProps,
      customBody,
      legal: buildLegalInfo(this.mailConfig),
    });

    const html = await render(element as ReactElement);
    const subject = subjectTemplate
      ? await this.templateEngine.renderSubject(subjectTemplate, variables)
      : null;

    this.logger.debug(`Rendered preview for ${templateType} (${language})`);

    return { html, subject };
  }

  getVariables(templateType: MailTemplateType): TemplateVariablesResponseDto {
    const { variables } = this.getConfig(templateType);

    return {
      templateType,
      translations: this.toVariableNodes(variables.translations, 'translations'),
      data: this.toVariableNodes(variables.data, 'data'),
    };
  }

  private assertValid(body: string, subjectTemplate?: string): void {
    const bodyResult = this.templateEngine.validate(body);
    if (!bodyResult.valid) {
      throw new BadRequestException({
        message: 'Template body contains syntax errors',
        errors: bodyResult.errors,
      });
    }

    if (!subjectTemplate) return;

    const subjectResult = this.templateEngine.validate(subjectTemplate);
    if (!subjectResult.valid) {
      throw new BadRequestException({
        message: 'Subject template contains syntax errors',
        errors: subjectResult.errors,
      });
    }
  }

  private buildPreviewVariables(
    templateType: MailTemplateType,
    language: string = DEFAULT_TEMPLATE_LANGUAGE,
  ): TemplateVariables {
    const config = this.getConfig(templateType);
    return config.buildVariables(
      this.getPreviewTranslations(config, language),
      this.getPreviewData(config),
    );
  }

  private getPreviewTranslations(
    config: TemplateConfig,
    language: string,
  ): Record<string, unknown> {
    const args = {
      ...config.previewArgs,
      appName: this.mailConfig.API_MAIL_FROM_NAME,
      year: new Date().getFullYear(),
    };

    const resolve = (key: string, extra?: Record<string, unknown>): unknown =>
      this.i18n.t(key, { lang: language, args: { ...args, ...extra } });

    const footer = resolve('mail.footer') as Record<string, unknown>;

    if (config.buildPreviewTranslations) {
      return config.buildPreviewTranslations(resolve, footer);
    }

    const {
      subject: _subject,
      subjectPending: _subjectPending,
      ...rest
    } = resolve(config.i18nKey) as Record<string, unknown>;

    return { ...rest, footer };
  }

  private getPreviewData(config: TemplateConfig): Record<string, unknown> {
    return config.previewData;
  }

  private toVariableNodes(schema: VariableSchemaObject, prefix: string): TemplateVariableNodeDto[] {
    return Object.entries(schema).map(([name, node]) =>
      this.toVariableNode(name, node, `${prefix}.${name}`),
    );
  }

  private toVariableNode(
    name: string,
    node: VariableSchemaNode,
    path: string,
  ): TemplateVariableNodeDto {
    if (typeof node === 'string') {
      return { name, path, type: node };
    }

    if (Array.isArray(node)) {
      const [item] = node;
      if (item === undefined) {
        return { name, path, type: 'array' };
      }
      const itemNode = this.toVariableNode(name, item, path);
      return { name, path, type: 'array', children: itemNode.children };
    }

    return {
      name,
      path,
      type: 'object',
      children: Object.entries(node).map(([childName, childNode]) =>
        this.toVariableNode(childName, childNode, `${path}.${childName}`),
      ),
    };
  }

  private toResponse(template: MailTemplate): MailTemplateResponseDto {
    return {
      id: template.id,
      templateType: template.templateType,
      language: template.language,
      subjectTemplate: template.subjectTemplate,
      body: template.body,
      isActive: template.isActive,
      isDefault: false,
      createdAt: template.createdAt,
      updatedAt: template.updatedAt,
    };
  }

  private cacheKey(
    organizationId: string,
    formId: string | null,
    templateType: MailTemplateType,
    language: string,
  ): string {
    return `${organizationId}:${formId ?? '-'}:${templateType}:${language}`;
  }

  private invalidateCache(
    organizationId: string,
    formId: string,
    templateType: MailTemplateType,
    language: string,
  ): void {
    this.activeTemplateCache.delete(this.cacheKey(organizationId, formId, templateType, language));
    this.activeTemplateCache.delete(this.cacheKey(organizationId, null, templateType, language));
  }
}
