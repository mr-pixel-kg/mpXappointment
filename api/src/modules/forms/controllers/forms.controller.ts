import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Req,
  HttpStatus,
  HttpCode,
  ForbiddenException,
} from '@nestjs/common';
import { Request } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiBody,
  ApiResponse,
} from '@nestjs/swagger';
import { FormsService } from '../services/forms.service';
import { FormSubmissionService } from '../services/form-submission.service';
import { FormDefinitionDto } from '../dto/form-definition.dto';
import {
  FormSubmissionDto,
  FormSubmissionResponseDto,
} from '../dto/form-submission.dto';
import { Form } from '../entities/form.entity';
import { FormSubmission } from '../entities/form-submission.entity';
import { DuplicateFormDto } from '../dto/duplicate-form.dto';
import { Auth } from '@/modules/auth/decorators/auth.decorator';
import { AuthType } from '@/modules/auth/enums/auth-type.enum';
import { CurrentOrganization } from '@/modules/organizations/decorators/current-organization.decorator';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { RequiredMembershipRole } from '@/modules/memberships/decorators/membership-role.decorator';
import { MembershipRole } from '@/modules/memberships/enums/membership-role.enum';

@ApiTags('Forms')
@Controller('organizations/:organizationId/forms')
@Auth(AuthType.Bearer)
export class FormsController {
  constructor(
    private readonly formsService: FormsService,
    private readonly submissionService: FormSubmissionService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new form' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiBody({ type: FormDefinitionDto })
  @ApiResponse({
    status: 201,
    description: 'Form created successfully',
    type: Form,
  })
  async createForm(
    @Body() formDefinition: FormDefinitionDto,
    @CurrentOrganization() organization: Organization,
  ): Promise<Form> {
    return await this.formsService.create(organization.id, formDefinition);
  }

  @Get(':formId')
  @Auth(AuthType.None)
  @ApiOperation({ summary: 'Get form definition by form ID' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiParam({ name: 'formId', description: 'Form identifier' })
  @ApiResponse({
    status: 200,
    description: 'Form definition retrieved',
    type: FormDefinitionDto,
  })
  async getForm(@Param('formId') formId: string): Promise<FormDefinitionDto> {
    const form = await this.formsService.findByFormId(formId);
    return form.definition;
  }

  @Put(':formId')
  @ApiOperation({ summary: 'Update form definition' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiParam({ name: 'formId', description: 'Form identifier' })
  @ApiBody({ type: FormDefinitionDto })
  @ApiResponse({
    status: 200,
    description: 'Form updated successfully',
    type: Form,
  })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async updateForm(
    @Param('formId') formId: string,
    @Body() formDefinition: FormDefinitionDto,
    @CurrentOrganization() organization: Organization,
  ): Promise<Form> {
    const form = await this.formsService.findByFormId(formId);
    if (form.organization.id !== organization.id) {
      throw new ForbiddenException(
        'You do not have permission to update this form',
      );
    }
    return await this.formsService.update(form.id, formDefinition);
  }

  @Delete(':formId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete form' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiParam({ name: 'formId', description: 'Form identifier' })
  @ApiResponse({ status: 204, description: 'Form deleted successfully' })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async deleteForm(
    @Param('formId') formId: string,
    @CurrentOrganization() organization: Organization,
  ): Promise<void> {
    const form = await this.formsService.findByFormId(formId);
    if (form.organization.id !== organization.id) {
      throw new ForbiddenException(
        'You do not have permission to delete this form',
      );
    }
    await this.formsService.delete(form.id);
  }

  @Post(':formId/duplicate')
  @ApiOperation({ summary: 'Duplicate an existing form' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiParam({ name: 'formId', description: 'Form identifier to duplicate' })
  @ApiBody({ type: DuplicateFormDto })
  @ApiResponse({
    status: 201,
    description: 'Form duplicated successfully',
    type: Form,
  })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async duplicateForm(
    @Param('formId') formId: string,
    @Body() duplicateDto: DuplicateFormDto,
    @CurrentOrganization() organization: Organization,
  ): Promise<Form> {
    const form = await this.formsService.findByFormId(formId);
    if (form.organization.id !== organization.id) {
      throw new ForbiddenException(
        'You do not have permission to duplicate this form',
      );
    }
    return await this.formsService.duplicate(
      form.id,
      duplicateDto.newFormId,
      duplicateDto.newTitle,
    );
  }

  @Post(':formId/submit')
  @Auth(AuthType.None)
  @ApiOperation({ summary: 'Submit form data' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiParam({ name: 'formId', description: 'Form identifier' })
  @ApiBody({ type: FormSubmissionDto })
  @ApiResponse({
    status: 200,
    description: 'Form submission processed',
    type: FormSubmissionResponseDto,
  })
  async submitForm(
    @Param('formId') formId: string,
    @Body() submission: FormSubmissionDto,
    @Req() request: Request,
  ): Promise<FormSubmissionResponseDto> {
    submission.formId = formId;
    const ip =
      request.ip ||
      (request.headers['x-forwarded-for'] as string) ||
      request.connection.remoteAddress;
    const userAgent = request.headers['user-agent'];
    return await this.submissionService.submitForm(submission, ip, userAgent);
  }

  @Get(':formId/submissions')
  @ApiOperation({ summary: 'Get form submissions' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiParam({ name: 'formId', description: 'Form identifier' })
  @ApiResponse({
    status: 200,
    description: 'Form submissions retrieved',
    type: [FormSubmission],
  })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async getSubmissions(
    @Param('formId') formId: string,
    @CurrentOrganization() organization: Organization,
  ): Promise<FormSubmission[]> {
    const form = await this.formsService.findByFormId(formId);
    if (form.organization.id !== organization.id) {
      throw new ForbiddenException(
        'You do not have permission to view submissions for this form',
      );
    }
    return await this.submissionService.findByForm(form.id);
  }

  @Get(':formId/stats')
  @ApiOperation({ summary: 'Get form submission statistics' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiParam({ name: 'formId', description: 'Form identifier' })
  @ApiResponse({
    status: 200,
    description: 'Submission statistics retrieved',
    schema: {
      type: 'object',
      properties: {
        total: { type: 'number' },
        pending: { type: 'number' },
        processed: { type: 'number' },
        failed: { type: 'number' },
      },
    },
  })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async getSubmissionStats(
    @Param('formId') formId: string,
    @CurrentOrganization() organization: Organization,
  ): Promise<{
    total: number;
    pending: number;
    processed: number;
    failed: number;
  }> {
    const form = await this.formsService.findByFormId(formId);
    if (form.organization.id !== organization.id) {
      throw new ForbiddenException(
        'You do not have permission to view statistics for this form',
      );
    }
    return await this.submissionService.getSubmissionStats(form.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all forms for organization' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiResponse({ status: 200, description: 'Forms retrieved', type: [Form] })
  async getForms(
    @CurrentOrganization() organization: Organization,
  ): Promise<Form[]> {
    return await this.formsService.findByOrganization(organization.id);
  }
}
