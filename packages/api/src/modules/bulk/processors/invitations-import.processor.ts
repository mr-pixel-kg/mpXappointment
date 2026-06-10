import { BadRequestException, forwardRef, Inject, Injectable, Logger } from '@nestjs/common';
import { QueryRunner } from 'typeorm';

import { OrganizationRole } from '../../../common/enums/organization-role.enum';
import { InvitationsService } from '../../invitations/invitations.service';
import { MembershipsService } from '../../memberships/memberships.service';
import { Organization } from '../../organizations/entities/organization.entity';
import { BulkRowResult, BulkRowStatus } from '../interfaces/bulk.interfaces';

interface InvitationRow {
  email: string;
  role?: string;
  language?: string;
}

@Injectable()
export class InvitationsImportProcessor {
  private readonly logger = new Logger(InvitationsImportProcessor.name);

  constructor(
    @Inject(forwardRef(() => InvitationsService))
    private readonly invitationsService: InvitationsService,
    @Inject(forwardRef(() => MembershipsService))
    private readonly membershipsService: MembershipsService,
  ) {}

  async process(
    rows: InvitationRow[],
    organization: Organization,
    inviterId: string,
    upsert: boolean,
    dryRun: boolean,
    queryRunner: QueryRunner,
    allowOwner = false,
  ): Promise<BulkRowResult[]> {
    const results: BulkRowResult[] = [];
    const errors: string[] = [];
    const seenEmails = new Set<string>();
    const validRoles = allowOwner ? ['member', 'admin', 'owner'] : ['member', 'admin'];
    const validRolesLabel = allowOwner ? '"member", "admin" or "owner"' : '"member" or "admin"';

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      const email = row.email?.toLowerCase().trim();

      if (!email) {
        errors.push(`Row ${rowNum}: email is required`);
        continue;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.push(`Row ${rowNum}: invalid email format "${email}"`);
        continue;
      }

      if (seenEmails.has(email)) {
        errors.push(`Row ${rowNum}: duplicate email "${email}" in CSV`);
        continue;
      }
      seenEmails.add(email);

      const role = row.role?.trim().toLowerCase() || 'member';
      if (!validRoles.includes(role)) {
        errors.push(`Row ${rowNum}: invalid role "${role}" (must be ${validRolesLabel})`);
        continue;
      }
    }

    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      const email = row.email.toLowerCase().trim();
      const role = row.role?.trim().toLowerCase() || 'member';
      const orgRole = role === 'admin' ? OrganizationRole.ADMIN : OrganizationRole.MEMBER;

      const existingMember = await this.membershipsService.findByOrganizationAndEmail(
        organization.id,
        email,
      );
      if (existingMember) {
        const isOwner = existingMember.role === OrganizationRole.OWNER;
        results.push({
          row: rowNum,
          status: BulkRowStatus.SKIPPED,
          identifier: email,
          reason: isOwner
            ? 'Organization owner — skipped'
            : 'Already a member of this organization',
        });
        continue;
      }

      if (role === 'owner') {
        results.push({
          row: rowNum,
          status: BulkRowStatus.SKIPPED,
          identifier: email,
          reason: 'Owner role cannot be invited — skipped',
        });
        continue;
      }

      const existingInvitation = (await queryRunner.manager
        .createQueryBuilder('OrganizationInvitation', 'inv')
        .where('inv.organizationId = :orgId', { orgId: organization.id })
        .andWhere('inv.email = :email', { email })
        .andWhere('inv.status = :status', { status: 'pending' })
        .getOne()) as { id: string; role: string } | null;

      if (existingInvitation && !upsert) {
        results.push({
          row: rowNum,
          status: BulkRowStatus.SKIPPED,
          identifier: email,
          resourceId: existingInvitation.id,
          reason: 'Pending invitation already exists',
        });
        continue;
      }

      if (dryRun) {
        results.push({
          row: rowNum,
          status: existingInvitation ? BulkRowStatus.UPDATED : BulkRowStatus.CREATED,
          identifier: email,
        });
        continue;
      }

      if (existingInvitation && upsert) {
        await queryRunner.manager.update('OrganizationInvitation', existingInvitation.id, {
          role: orgRole,
        });
        results.push({
          row: rowNum,
          status: BulkRowStatus.UPDATED,
          identifier: email,
          resourceId: existingInvitation.id,
        });
      } else {
        const invitation = await this.invitationsService.create(
          organization.id,
          inviterId,
          organization,
          { email, role: orgRole },
        );
        results.push({
          row: rowNum,
          status: BulkRowStatus.CREATED,
          identifier: email,
          resourceId: invitation.id,
        });
      }
    }

    return results;
  }
}
