import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { FAVICON_VALIDATION } from '../../storage/constants/storage.constants';
import { FaviconValidationPipe } from '../../storage/file-validation.pipe';

import { ActiveForm } from '../../common/decorators/active-form.decorator';
import { FormRole } from '../../common/enums/form-role.enum';
import { FormVisibility } from '../../common/enums/form-visibility.enum';
import { ActiveOrganization } from '../../common/decorators/active-organization.decorator';
import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { Organization } from '../organizations/entities/organization.entity';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import type { OrganizationAccess } from '../rbac/effective-role';
import { resolveEffectiveRole } from '../rbac/effective-role';
import { FormsService } from './forms.service';
import { FormMembersService } from './form-members.service';
import { AddFormMemberDto } from './dto/add-form-member.dto';
import { AdminFormQueryDto } from './dto/admin-form-query.dto';
import { PaginatedAdminFormResponseDto } from './dto/admin-form-response.dto';
import { FormMemberQueryDto } from './dto/form-member-query.dto';
import { FormMemberResponseDto } from './dto/form-member-response.dto';
import { FormQueryDto } from './dto/form-query.dto';
import { FormResponseDto } from './dto/form-response.dto';
import { CreateFormDto } from './dto/create-form.dto';
import { PaginatedFormMemberResponseDto } from './dto/paginated-form-member-response.dto';
import { PaginatedFormResponseDto } from './dto/paginated-form-response.dto';
import { UpdateFormDto } from './dto/update-form.dto';
import { UpdateFormMemberDto } from './dto/update-form-member.dto';
import { UpdateFormSchemaDto } from './dto/update-form-schema.dto';
import { Form } from './entities/form.entity';
import { FormMember } from './entities/form-member.entity';

@ApiTags('Forms')
@ApiBearerAuth('access_token')
@Controller()
export class FormsController {
  constructor(
    private readonly formsService: FormsService,
    private readonly formMembersService: FormMembersService,
  ) {}

  @Get('forms')
  @RequirePermissions(['global:forms.read'])
  @ApiOperation({ summary: 'List All Forms (Admin)' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of all forms across organizations',
    type: PaginatedAdminFormResponseDto,
  })
  findAllAdmin(@Query() query: AdminFormQueryDto): Promise<PaginatedAdminFormResponseDto> {
    return this.formsService.findAllAdmin(query);
  }

  @Post('organizations/:organizationId/forms')
  @RequirePermissions(['organization:forms.create'])
  @ApiOperation({ summary: 'Create Form' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({ status: 201, description: 'Form created', type: FormResponseDto })
  async create(
    @ActiveOrganization('organization') organization: Organization,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: CreateFormDto,
  ): Promise<FormResponseDto> {
    return this.formsService.create(organization.id, activeUser.userId, dto);
  }

  @Get('organizations/:organizationId/forms')
  @RequirePermissions(['organization:forms.read'])
  @ApiOperation({ summary: 'List Forms' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of accessible forms',
    type: PaginatedFormResponseDto,
  })
  async findAll(
    @ActiveOrganization('organization') organization: Organization,
    @ActiveOrganization('access') access: OrganizationAccess,
    @ActiveUser() activeUser: ActiveUserData,
    @Query() query: FormQueryDto,
  ): Promise<PaginatedFormResponseDto> {
    return this.formsService.findByOrganizationPaginated(
      organization.id,
      activeUser.userId,
      access,
      query,
    );
  }

  @Get('organizations/:organizationId/forms/by-slug/:slug')
  @RequirePermissions(['organization:forms.read'])
  @ApiOperation({ summary: 'Get Form by Slug' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'slug', description: 'Form slug' })
  @ApiResponse({ status: 200, description: 'Form details', type: FormResponseDto })
  @ApiResponse({ status: 404, description: 'Form not found' })
  async findBySlug(
    @ActiveOrganization('organization') organization: Organization,
    @ActiveOrganization('access') access: OrganizationAccess,
    @Param('slug') slug: string,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<FormResponseDto> {
    const form = await this.formsService.findBySlug(organization.id, slug);
    const formMember = await this.formMembersService.findMemberByUserId(form.id, activeUser.userId);
    const memberRole = formMember?.role ?? null;
    const accessRole = resolveEffectiveRole(FormRole, {
      ...access,
      memberRole,
      orgVisible: form.visibility === FormVisibility.ORGANIZATION,
    });
    return this.formsService.toFormResponse(form, memberRole, accessRole);
  }

  @Get('organizations/:organizationId/forms/:formId')
  @RequirePermissions(['form:form.read'])
  @ApiOperation({ summary: 'Get Form' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Form details', type: FormResponseDto })
  @ApiResponse({ status: 403, description: 'No access to this form' })
  @ApiResponse({ status: 404, description: 'Form not found' })
  findOne(
    @ActiveForm('form') form: Form,
    @ActiveForm('formMember') formMember: FormMember | null,
    @ActiveForm('accessRole') accessRole: FormRole | null,
  ): FormResponseDto {
    return this.formsService.toFormResponse(form, formMember?.role ?? null, accessRole);
  }

  @Patch('organizations/:organizationId/forms/:formId')
  @RequirePermissions(['form:form.update'])
  @ApiOperation({ summary: 'Update Form' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiBody({ type: UpdateFormDto })
  @ApiResponse({ status: 200, description: 'Form updated', type: FormResponseDto })
  @ApiResponse({ status: 403, description: 'Requires editor or owner access' })
  @ApiResponse({ status: 404, description: 'Form not found' })
  async update(
    @ActiveForm('form') form: Form,
    @ActiveForm('formMember') formMember: FormMember | null,
    @ActiveForm('accessRole') accessRole: FormRole | null,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: UpdateFormDto,
  ): Promise<FormResponseDto> {
    return this.formsService.update(form, formMember, accessRole, activeUser.userId, dto);
  }

  @Delete('organizations/:organizationId/forms/:formId')
  @RequirePermissions(['form:form.delete'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete Form' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Form deleted' })
  @ApiResponse({ status: 403, description: 'Only owner can delete' })
  @ApiResponse({ status: 404, description: 'Form not found' })
  async delete(
    @ActiveForm('form') form: Form,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<void> {
    await this.formsService.delete(form, activeUser.userId);
  }

  @Post('organizations/:organizationId/forms/:formId/favicon')
  @RequirePermissions(['form:form.update'])
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: FAVICON_VALIDATION.maxSize } }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload Form Favicon' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiResponse({ status: 200, description: 'Favicon uploaded', type: FormResponseDto })
  async uploadFavicon(
    @ActiveForm('form') form: Form,
    @ActiveForm('formMember') formMember: FormMember | null,
    @ActiveForm('accessRole') accessRole: FormRole | null,
    @ActiveUser() activeUser: ActiveUserData,
    @UploadedFile(FaviconValidationPipe) file: Express.Multer.File,
  ): Promise<FormResponseDto> {
    return this.formsService.uploadFavicon(
      form.id,
      formMember,
      accessRole,
      activeUser.userId,
      file,
    );
  }

  @Delete('organizations/:organizationId/forms/:formId/favicon')
  @RequirePermissions(['form:form.update'])
  @ApiOperation({ summary: 'Delete Form Favicon' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Favicon deleted', type: FormResponseDto })
  @ApiResponse({ status: 404, description: 'Form has no favicon' })
  async deleteFavicon(
    @ActiveForm('form') form: Form,
    @ActiveForm('formMember') formMember: FormMember | null,
    @ActiveForm('accessRole') accessRole: FormRole | null,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<FormResponseDto> {
    return this.formsService.deleteFavicon(form.id, formMember, accessRole, activeUser.userId);
  }

  @Get('organizations/:organizationId/forms/:formId/schema')
  @RequirePermissions(['form:form.read'])
  @ApiOperation({ summary: 'Get Form Schema' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Form schema' })
  @ApiResponse({ status: 404, description: 'Form not found' })
  getSchema(@ActiveForm('form') form: Form) {
    return {
      id: form.id,
      schema: form.schema,
      updatedAt: form.updatedAt,
    };
  }

  @Patch('organizations/:organizationId/forms/:formId/schema')
  @RequirePermissions(['form:form.update'])
  @ApiOperation({ summary: 'Update Form Schema' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiBody({ type: UpdateFormSchemaDto })
  @ApiResponse({ status: 200, description: 'Form schema updated' })
  @ApiResponse({ status: 403, description: 'Requires editor or owner access' })
  @ApiResponse({ status: 404, description: 'Form not found' })
  async updateSchema(
    @ActiveForm('form') form: Form,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: UpdateFormSchemaDto,
  ) {
    const updated = await this.formsService.updateSchema(form, activeUser.userId, dto.schema);
    return {
      id: updated.id,
      schema: updated.schema,
      updatedAt: updated.updatedAt,
    };
  }

  @Get('organizations/:organizationId/forms/:formId/members')
  @RequirePermissions(['form:members.read'])
  @ApiOperation({ summary: 'List Form Members' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of form members',
    type: PaginatedFormMemberResponseDto,
  })
  async findMembers(
    @ActiveForm('form') form: Form,
    @Query() query: FormMemberQueryDto,
  ): Promise<PaginatedFormMemberResponseDto> {
    return this.formMembersService.findByFormPaginated(form.id, query);
  }

  @Post('organizations/:organizationId/forms/:formId/members')
  @RequirePermissions(['form:members.add'])
  @ApiOperation({ summary: 'Add Form Member' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiBody({ type: AddFormMemberDto })
  @ApiResponse({ status: 201, description: 'Member added', type: FormMemberResponseDto })
  @ApiResponse({ status: 400, description: 'User not in organization or already a member' })
  @ApiResponse({ status: 403, description: 'Requires editor or owner access' })
  async addMember(
    @ActiveForm('form') form: Form,
    @ActiveForm('accessRole') actorRole: FormRole | null,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: AddFormMemberDto,
  ): Promise<FormMemberResponseDto> {
    return this.formMembersService.addMember(form, actorRole, activeUser.userId, dto);
  }

  @Patch('organizations/:organizationId/forms/:formId/members/:memberId')
  @RequirePermissions(['form:members.update'])
  @ApiOperation({ summary: 'Update member role' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiParam({ name: 'memberId', description: 'Form Member ID', format: 'uuid' })
  @ApiBody({ type: UpdateFormMemberDto })
  @ApiResponse({ status: 200, description: 'Member role updated', type: FormMemberResponseDto })
  @ApiResponse({ status: 400, description: 'Cannot change your own role' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Member not found' })
  async updateMemberRole(
    @ActiveForm('form') form: Form,
    @ActiveForm('accessRole') actorRole: FormRole | null,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: UpdateFormMemberDto,
  ): Promise<FormMemberResponseDto> {
    return this.formMembersService.updateMemberRole(
      form.id,
      memberId,
      actorRole,
      activeUser.userId,
      dto,
    );
  }

  @Delete('organizations/:organizationId/forms/:formId/members/me')
  @RequirePermissions(['form:form.read'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Leave Form' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Left form' })
  @ApiResponse({ status: 403, description: 'Owner cannot leave' })
  async leave(
    @ActiveForm('form') form: Form,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<void> {
    await this.formMembersService.leave(form.id, activeUser.userId);
  }

  @Delete('organizations/:organizationId/forms/:formId/members/:memberId')
  @RequirePermissions(['form:members.remove'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove Form Member' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'formId', description: 'Form ID', format: 'uuid' })
  @ApiParam({ name: 'memberId', description: 'Form Member ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Member removed' })
  @ApiResponse({ status: 400, description: 'Cannot remove yourself' })
  @ApiResponse({ status: 403, description: 'Cannot remove owner' })
  @ApiResponse({ status: 404, description: 'Member not found' })
  async removeMember(
    @ActiveForm('form') form: Form,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<void> {
    await this.formMembersService.removeMember(form.id, memberId, activeUser.userId);
  }
}
