import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { render } from '@react-email/render';
import { I18nService } from 'nestjs-i18n';
import { createElement } from 'react';
import type { ReactElement } from 'react';
import { FindOperator, IsNull, Repository } from 'typeorm';

import type { MailConfig } from '../../config/mail.config';
import { ActorType, EventTypes } from '../audit/constants/audit.constants';
import { AuditService } from '../audit/audit.service';
import { buildPreviewTranslations } from '../mail/interfaces/template-config.interface';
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
import { MailTemplateResolvedFrom } from './enums/mail-template-resolved-from.enum';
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
      order: { templateType: 'ASC' },
    });

    return templates
      .sort((a, b) => {
        if (a.templateType !== b.templateType) return a.templateType.localeCompare(b.templateType);
        return (a.language ?? '').localeCompare(b.language ?? '');
      })
      .map((template) => this.toResponse(template));
  }

  async findOne(
    organizationId: string,
    formId: string,
    templateType: MailTemplateType,
    language: string | null,
  ): Promise<MailTemplateResponseDto> {
    const config = this.getConfig(templateType);

    const template = await this.repository.findOne({
      where: {
        organization: { id: organizationId },
        form: { id: formId },
        templateType,
        language: this.languageCriteria(language),
      },
    });

    if (template) return this.toResponse(template);

    if (language !== null) {
      const shared = await this.repository.findOne({
        where: {
          organization: { id: organizationId },
          form: { id: formId },
          templateType,
          language: IsNull(),
        },
      });

      if (shared) {
        return { ...this.toResponse(shared), resolvedFrom: MailTemplateResolvedFrom.SHARED };
      }
    }

    return {
      id: '',
      templateType,
      language,
      resolvedFrom: MailTemplateResolvedFrom.DEFAULT,
      subjectTemplate: null,
      body: config.defaultBody,
      isActive: true,
      isDefault: true,
      createdAt: null,
      updatedAt: null,
    };
  }

  async upsert(
    organizationId: string,
    formId: string,
    templateType: MailTemplateType,
    language: string | null,
    dto: UpsertMailTemplateDto,
    userId?: string,
  ): Promise<MailTemplateResponseDto> {
    this.getConfig(templateType);
    this.assertValid(dto.body, dto.subjectTemplate);

    const existing = await this.repository.findOne({
      where: {
        organization: { id: organizationId },
        form: { id: formId },
        templateType,
        language: this.languageCriteria(language),
      },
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
      resourceName: `${templateType}:${language ?? MailTemplateResolvedFrom.SHARED}`,
      metadata: { organizationId, formId, templateType, language, isActive: saved.isActive },
    });

    return this.toResponse(saved);
  }

  async delete(
    organizationId: string,
    formId: string,
    templateType: MailTemplateType,
    language: string | null,
    userId?: string,
  ): Promise<void> {
    const template = await this.repository.findOne({
      where: {
        organization: { id: organizationId },
        form: { id: formId },
        templateType,
        language: this.languageCriteria(language),
      },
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
      resourceName: `${templateType}:${language ?? MailTemplateResolvedFrom.SHARED}`,
      metadata: { organizationId, formId, templateType, language },
    });
  }

  async unlinkLanguage(
    organizationId: string,
    formId: string,
    templateType: MailTemplateType,
    language: string,
    userId?: string,
  ): Promise<MailTemplateResponseDto> {
    const existing = await this.repository.findOne({
      where: { organization: { id: organizationId }, form: { id: formId }, templateType, language },
    });

    if (existing) return this.toResponse(existing);

    const resolved = await this.findOne(organizationId, formId, templateType, language);

    return this.upsert(
      organizationId,
      formId,
      templateType,
      language,
      {
        body: resolved.body,
        subjectTemplate: resolved.subjectTemplate ?? undefined,
        isActive: resolved.isActive,
      },
      userId,
    );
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
      template = await this.findActiveIn(organizationId, formId, templateType, language);
      template ??= await this.findActiveIn(organizationId, formId, templateType, null);
    }

    template ??= await this.findActiveIn(organizationId, null, templateType, language);
    template ??= await this.findActiveIn(organizationId, null, templateType, null);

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

  private languageCriteria(language: string | null): FindOperator<string> | string {
    return language === null ? IsNull() : language;
  }

  private findActiveIn(
    organizationId: string,
    formId: string | null,
    templateType: MailTemplateType,
    language: string | null,
  ): Promise<MailTemplate | null> {
    return this.repository.findOne({
      where: {
        organization: { id: organizationId },
        form: { id: formId === null ? IsNull() : formId },
        templateType,
        language: this.languageCriteria(language),
        isActive: true,
      },
    });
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

    return buildPreviewTranslations(
      config,
      (key, translateArgs) => this.i18n.t(key, { lang: language, args: translateArgs }),
      args,
    );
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
      resolvedFrom:
        template.language === null
          ? MailTemplateResolvedFrom.SHARED
          : MailTemplateResolvedFrom.LANGUAGE,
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
    language: string | null,
  ): string {
    return `${organizationId}:${formId ?? '-'}:${templateType}:${language ?? '-'}`;
  }

  private invalidateCache(
    organizationId: string,
    formId: string,
    templateType: MailTemplateType,
    language: string | null,
  ): void {
    if (language !== null) {
      this.activeTemplateCache.delete(
        this.cacheKey(organizationId, formId, templateType, language),
      );
      this.activeTemplateCache.delete(this.cacheKey(organizationId, null, templateType, language));
      return;
    }

    const formPrefix = `${organizationId}:${formId}:${templateType}:`;
    const orgPrefix = `${organizationId}:-:${templateType}:`;

    for (const key of this.activeTemplateCache.keys()) {
      if (key.startsWith(formPrefix) || key.startsWith(orgPrefix)) {
        this.activeTemplateCache.delete(key);
      }
    }
  }
}
