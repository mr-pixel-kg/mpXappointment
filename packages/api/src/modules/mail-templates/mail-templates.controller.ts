import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseEnumPipe,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ActiveForm } from '../../common/decorators/active-form.decorator';
import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { Form } from '../forms/entities/form.entity';
import { SUPPORTED_TEMPLATE_LANGUAGES } from '../mail/template-engine/template-engine.constants';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { MailTemplateResponseDto } from './dto/mail-template-response.dto';
import { PreviewTemplateDto } from './dto/preview-template.dto';
import { TemplatePreviewResponseDto } from './dto/template-preview-response.dto';
import { TemplateValidationResponseDto } from './dto/template-validation-response.dto';
import { TemplateVariablesResponseDto } from './dto/template-variables-response.dto';
import { UpsertMailTemplateDto } from './dto/upsert-mail-template.dto';
import { ValidateTemplateDto } from './dto/validate-template.dto';
import { MailTemplateType } from './enums/mail-template-type.enum';
import { MailTemplatesService } from './mail-templates.service';
import {
  SHARED_LANGUAGE_SEGMENT,
  TemplateLanguageOrSharedPipe,
} from './pipes/template-language-or-shared.pipe';
import { TemplateLanguagePipe } from './pipes/template-language.pipe';

const LANGUAGE_OR_SHARED_ENUM = [...SUPPORTED_TEMPLATE_LANGUAGES, SHARED_LANGUAGE_SEGMENT];

const TemplateTypeParam = () =>
  new ParseEnumPipe(MailTemplateType, { errorHttpStatusCode: HttpStatus.NOT_FOUND });

@ApiTags('Mail Templates')
@ApiBearerAuth('access_token')
@Controller()
export class MailTemplatesController {
  constructor(private readonly mailTemplatesService: MailTemplatesService) {}

  @Get('organizations/:organizationId/forms/:formId/mail-templates')
  @RequirePermissions(['form:form.update'])
  @ApiOperation({ summary: 'List all custom mail templates for a form' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Saved mail templates',
    type: [MailTemplateResponseDto],
  })
  async findAll(@ActiveForm('form') form: Form): Promise<MailTemplateResponseDto[]> {
    return this.mailTemplatesService.findAllByForm(form.organization.id, form.id);
  }

  @Get('organizations/:organizationId/forms/:formId/mail-templates/:templateType/:language')
  @RequirePermissions(['form:form.update'])
  @ApiOperation({ summary: 'Get a mail template, falling back to the built-in default' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiParam({ name: 'templateType', enum: MailTemplateType })
  @ApiParam({ name: 'language', enum: LANGUAGE_OR_SHARED_ENUM })
  @ApiResponse({ status: 200, description: 'Mail template', type: MailTemplateResponseDto })
  async findOne(
    @ActiveForm('form') form: Form,
    @Param('templateType', TemplateTypeParam()) templateType: MailTemplateType,
    @Param('language', TemplateLanguageOrSharedPipe) language: string | null,
  ): Promise<MailTemplateResponseDto> {
    return this.mailTemplatesService.findOne(form.organization.id, form.id, templateType, language);
  }

  @Put('organizations/:organizationId/forms/:formId/mail-templates/:templateType/:language')
  @RequirePermissions(['form:form.update'])
  @ApiOperation({ summary: 'Create or update a mail template' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiParam({ name: 'templateType', enum: MailTemplateType })
  @ApiParam({ name: 'language', enum: LANGUAGE_OR_SHARED_ENUM })
  @ApiResponse({ status: 200, description: 'Saved mail template', type: MailTemplateResponseDto })
  @ApiResponse({ status: 400, description: 'Template contains syntax errors' })
  async upsert(
    @ActiveForm('form') form: Form,
    @ActiveUser() activeUser: ActiveUserData,
    @Param('templateType', TemplateTypeParam()) templateType: MailTemplateType,
    @Param('language', TemplateLanguageOrSharedPipe) language: string | null,
    @Body() dto: UpsertMailTemplateDto,
  ): Promise<MailTemplateResponseDto> {
    return this.mailTemplatesService.upsert(
      form.organization.id,
      form.id,
      templateType,
      language,
      dto,
      activeUser.userId,
    );
  }

  @Delete('organizations/:organizationId/forms/:formId/mail-templates/:templateType/:language')
  @RequirePermissions(['form:form.update'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a custom mail template and revert to the built-in default' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiParam({ name: 'templateType', enum: MailTemplateType })
  @ApiParam({ name: 'language', enum: LANGUAGE_OR_SHARED_ENUM })
  @ApiResponse({ status: 204, description: 'Mail template deleted' })
  @ApiResponse({ status: 404, description: 'Mail template not found' })
  async delete(
    @ActiveForm('form') form: Form,
    @ActiveUser() activeUser: ActiveUserData,
    @Param('templateType', TemplateTypeParam()) templateType: MailTemplateType,
    @Param('language', TemplateLanguageOrSharedPipe) language: string | null,
  ): Promise<void> {
    return this.mailTemplatesService.delete(
      form.organization.id,
      form.id,
      templateType,
      language,
      activeUser.userId,
    );
  }

  @Post('organizations/:organizationId/forms/:formId/mail-templates/:templateType/:language/unlink')
  @RequirePermissions(['form:form.update'])
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Give a language its own template, seeded from the currently resolved one',
  })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiParam({ name: 'templateType', enum: MailTemplateType })
  @ApiParam({ name: 'language', enum: SUPPORTED_TEMPLATE_LANGUAGES })
  @ApiResponse({
    status: 200,
    description: 'Unlinked mail template',
    type: MailTemplateResponseDto,
  })
  async unlink(
    @ActiveForm('form') form: Form,
    @ActiveUser() activeUser: ActiveUserData,
    @Param('templateType', TemplateTypeParam()) templateType: MailTemplateType,
    @Param('language', TemplateLanguagePipe) language: string,
  ): Promise<MailTemplateResponseDto> {
    return this.mailTemplatesService.unlinkLanguage(
      form.organization.id,
      form.id,
      templateType,
      language,
      activeUser.userId,
    );
  }

  @Post('organizations/:organizationId/forms/:formId/mail-templates/:templateType/:language/relink')
  @RequirePermissions(['form:form.update'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Drop a language-specific template so it follows the shared one again' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiParam({ name: 'templateType', enum: MailTemplateType })
  @ApiParam({ name: 'language', enum: SUPPORTED_TEMPLATE_LANGUAGES })
  @ApiResponse({ status: 204, description: 'Language relinked to the shared template' })
  @ApiResponse({ status: 404, description: 'Mail template not found' })
  async relink(
    @ActiveForm('form') form: Form,
    @ActiveUser() activeUser: ActiveUserData,
    @Param('templateType', TemplateTypeParam()) templateType: MailTemplateType,
    @Param('language', TemplateLanguagePipe) language: string,
  ): Promise<void> {
    return this.mailTemplatesService.delete(
      form.organization.id,
      form.id,
      templateType,
      language,
      activeUser.userId,
    );
  }

  @Post('organizations/:organizationId/forms/:formId/mail-templates/validate')
  @RequirePermissions(['form:form.update'])
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Validate a template body and subject' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Validation result',
    type: TemplateValidationResponseDto,
  })
  async validate(@Body() dto: ValidateTemplateDto): Promise<TemplateValidationResponseDto> {
    return this.mailTemplatesService.validateTemplate(
      dto.templateType,
      dto.body,
      dto.subjectTemplate,
    );
  }

  @Post('organizations/:organizationId/forms/:formId/mail-templates/preview')
  @RequirePermissions(['form:form.update'])
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Render a preview of the template with sample data' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Rendered preview', type: TemplatePreviewResponseDto })
  @ApiResponse({ status: 400, description: 'Template contains syntax errors' })
  async preview(@Body() dto: PreviewTemplateDto): Promise<TemplatePreviewResponseDto> {
    return this.mailTemplatesService.renderPreview(
      dto.templateType,
      dto.language,
      dto.body,
      dto.subjectTemplate,
    );
  }

  @Get('organizations/:organizationId/mail-templates/defaults/:templateType')
  @RequirePermissions(['organization:forms.read'])
  @ApiOperation({ summary: 'Get the built-in default body for a template type' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'templateType', enum: MailTemplateType })
  @ApiResponse({ status: 200, description: 'Built-in default template body' })
  getDefault(@Param('templateType', TemplateTypeParam()) templateType: MailTemplateType): {
    templateType: MailTemplateType;
    body: string;
  } {
    return { templateType, body: this.mailTemplatesService.getDefaultBody(templateType) };
  }

  @Get('organizations/:organizationId/mail-templates/variables/:templateType')
  @RequirePermissions(['organization:forms.read'])
  @ApiOperation({ summary: 'Get the variables available to a template type' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'templateType', enum: MailTemplateType })
  @ApiResponse({
    status: 200,
    description: 'Available template variables',
    type: TemplateVariablesResponseDto,
  })
  getVariables(
    @Param('templateType', TemplateTypeParam()) templateType: MailTemplateType,
  ): TemplateVariablesResponseDto {
    return this.mailTemplatesService.getVariables(templateType);
  }
}
