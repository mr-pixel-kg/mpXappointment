import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  HttpStatus,
  HttpCode,
  ForbiddenException,
  Patch,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiBody,
  ApiResponse,
} from '@nestjs/swagger';
import { FormsService } from './services/forms.service';
import { FormSubmissionService } from './services/form-submission.service';
import { TemplateService } from './services/template.service';
import { CreateFormDto } from './dto/create-form.dto';
import { UpdateFormDto } from './dto/update-form.dto';

import { Form } from './entities/form.entity';
import { FormSubmission } from './entities/form-submission.entity';
import { Auth } from '@/modules/auth/decorators/auth.decorator';
import { AuthType } from '@/modules/auth/enums/auth-type.enum';
import { CurrentOrganization } from '@/modules/organizations/decorators/current-organization.decorator';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { RequiredMembershipRole } from '@/modules/memberships/decorators/membership-role.decorator';
import { MembershipRole } from '@/modules/memberships/enums/membership-role.enum';
import { TemplateInfo } from './templates/template.interface';

@ApiTags('Forms')
@Controller()
export class FormsController {
  constructor(
    private readonly formsService: FormsService,
    private readonly submissionService: FormSubmissionService,
    private readonly templateService: TemplateService,
  ) {}

  @Get('templates')
  @Auth(AuthType.None)
  @ApiOperation({ summary: 'Get all available form templates' })
  @ApiResponse({
    status: 200,
    description: 'Available templates retrieved',
    type: [Object],
  })
  getTemplates(): TemplateInfo[] {
    return this.templateService.getAvailableTemplates();
  }

  @Post('organizations/:organizationId/forms')
  @Auth(AuthType.Bearer)
  @RequiredMembershipRole(MembershipRole.MEMBER)
  @ApiOperation({
    summary: 'Create a new form',
    description:
      'Create a new form with steps. Each step can either use a predefined template OR custom fields, but not both. Template steps use the "template" property with optional "config". Custom steps use the "fields" array.',
  })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiBody({
    type: CreateFormDto,
    examples: {
      'Template Step': {
        value: {
          name: 'Appointment Booking Form',
          description: 'Book your appointment',
          steps: [
            {
              title: 'Select Date & Time',
              description: 'Choose your preferred appointment slot',
              template: 'dateTimeSelect',
              config: {
                allowedDays: ['monday', 'tuesday', 'wednesday'],
                durations: [
                  {
                    label: '20min',
                    value: '20',
                  },
                  {
                    label: '40min',
                    value: '40',
                  },
                ],
              },
            },
          ],
        },
      },
      'Custom Fields Step': {
        value: {
          name: 'Contact Form',
          description: 'Get in touch with us',
          steps: [
            {
              title: 'Your Information',
              description: 'Please provide your details',
              fields: [
                {
                  name: 'firstName',
                  label: 'First Name',
                  type: 'text',
                  required: true,
                },
                {
                  name: 'email',
                  label: 'Email',
                  type: 'email',
                  required: true,
                },
              ],
            },
          ],
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Form created successfully',
    type: Form,
  })
  async createForm(
    @Body() createFormDto: CreateFormDto,
    @CurrentOrganization() organization: Organization,
  ): Promise<Form> {
    return await this.formsService.create(organization.id, createFormDto);
  }

  @Get('organizations/:organizationId/forms')
  @Auth(AuthType.Bearer)
  @RequiredMembershipRole(MembershipRole.MEMBER)
  @ApiOperation({ summary: 'Get all forms for organization' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiResponse({ status: 200, description: 'Forms retrieved', type: [Form] })
  async getForms(
    @CurrentOrganization() organization: Organization,
  ): Promise<Form[]> {
    return await this.formsService.findByOrganization(organization.id);
  }

  @Get('organizations/:organizationId/forms/:formId')
  @Auth(AuthType.Bearer)
  @RequiredMembershipRole(MembershipRole.MEMBER)
  @ApiOperation({ summary: 'Get form by ID' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiParam({ name: 'formId', description: 'Form UUID' })
  @ApiResponse({
    status: 200,
    description: 'Form retrieved',
    type: Form,
  })
  async getFormById(
    @Param('formId') formId: string,
    @CurrentOrganization() organization: Organization,
  ): Promise<Form> {
    const form = await this.formsService.findById(formId);
    if (form.organization.id !== organization.id) {
      throw new ForbiddenException(
        'You do not have permission to access this form',
      );
    }
    return form;
  }

  @Put('organizations/:organizationId/forms/:formId')
  @Auth(AuthType.Bearer)
  @RequiredMembershipRole(MembershipRole.MEMBER)
  @ApiOperation({ summary: 'Update form' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiParam({ name: 'formId', description: 'Form UUID' })
  @ApiBody({ type: UpdateFormDto })
  @ApiResponse({
    status: 200,
    description: 'Form updated successfully',
    type: Form,
  })
  async updateForm(
    @Param('formId') formId: string,
    @Body() updateFormDto: UpdateFormDto,
    @CurrentOrganization() organization: Organization,
  ): Promise<Form> {
    const form = await this.formsService.findById(formId);
    if (form.organization.id !== organization.id) {
      throw new ForbiddenException(
        'You do not have permission to update this form',
      );
    }
    return await this.formsService.update(formId, updateFormDto);
  }

  @Delete('organizations/:organizationId/forms/:formId')
  @Auth(AuthType.Bearer)
  @RequiredMembershipRole(MembershipRole.MEMBER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete form' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiParam({ name: 'formId', description: 'Form UUID' })
  @ApiResponse({ status: 204, description: 'Form deleted successfully' })
  async deleteForm(
    @Param('formId') formId: string,
    @CurrentOrganization() organization: Organization,
  ): Promise<void> {
    const form = await this.formsService.findById(formId);
    if (form.organization.id !== organization.id) {
      throw new ForbiddenException(
        'You do not have permission to delete this form',
      );
    }
    await this.formsService.delete(formId);
  }

  @Patch('organizations/:organizationId/forms/:formId/publish')
  @Auth(AuthType.Bearer)
  @RequiredMembershipRole(MembershipRole.MEMBER)
  @ApiOperation({ summary: 'Publish form' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiParam({ name: 'formId', description: 'Form UUID' })
  @ApiResponse({
    status: 200,
    description: 'Form published successfully',
    type: Form,
  })
  async publishForm(
    @Param('formId') formId: string,
    @CurrentOrganization() organization: Organization,
  ): Promise<Form> {
    const form = await this.formsService.findById(formId);
    if (form.organization.id !== organization.id) {
      throw new ForbiddenException(
        'You do not have permission to publish this form',
      );
    }
    return await this.formsService.publishForm(formId);
  }

  @Patch('organizations/:organizationId/forms/:formId/unpublish')
  @Auth(AuthType.Bearer)
  @RequiredMembershipRole(MembershipRole.MEMBER)
  @ApiOperation({ summary: 'Unpublish form' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiParam({ name: 'formId', description: 'Form UUID' })
  @ApiResponse({
    status: 200,
    description: 'Form unpublished successfully',
    type: Form,
  })
  async unpublishForm(
    @Param('formId') formId: string,
    @CurrentOrganization() organization: Organization,
  ): Promise<Form> {
    const form = await this.formsService.findById(formId);
    if (form.organization.id !== organization.id) {
      throw new ForbiddenException(
        'You do not have permission to unpublish this form',
      );
    }
    return await this.formsService.unpublishForm(formId);
  }

  @Get('organizations/:organizationId/forms/:formId/submissions')
  @Auth(AuthType.Bearer)
  @RequiredMembershipRole(MembershipRole.MEMBER)
  @ApiOperation({ summary: 'Get form submissions' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiParam({ name: 'formId', description: 'Form UUID' })
  @ApiResponse({
    status: 200,
    description: 'Form submissions retrieved',
    type: [FormSubmission],
  })
  async getSubmissions(
    @Param('formId') formId: string,
    @CurrentOrganization() organization: Organization,
  ): Promise<FormSubmission[]> {
    const form = await this.formsService.findById(formId);
    if (form.organization.id !== organization.id) {
      throw new ForbiddenException(
        'You do not have permission to view submissions for this form',
      );
    }
    return await this.submissionService.findSubmissionsByForm(formId);
  }

  @Get('organizations/:organizationId/forms/:formId/stats')
  @Auth(AuthType.Bearer)
  @RequiredMembershipRole(MembershipRole.MEMBER)
  @ApiOperation({ summary: 'Get form submission statistics' })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiParam({ name: 'formId', description: 'Form UUID' })
  @ApiResponse({
    status: 200,
    description: 'Submission statistics retrieved',
    schema: {
      type: 'object',
      properties: {
        total: { type: 'number' },
        submitted: { type: 'number' },
        completed: { type: 'number' },
        failed: { type: 'number' },
        calendarAssignments: { type: 'number' },
      },
    },
  })
  async getSubmissionStats(
    @Param('formId') formId: string,
    @CurrentOrganization() organization: Organization,
  ): Promise<{
    total: number;
    submitted: number;
    completed: number;
    failed: number;
    calendarAssignments: number;
  }> {
    const form = await this.formsService.findById(formId);
    if (form.organization.id !== organization.id) {
      throw new ForbiddenException(
        'You do not have permission to view statistics for this form',
      );
    }
    return await this.submissionService.getSubmissionStats(formId);
  }
}
