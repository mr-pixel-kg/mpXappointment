import { BadRequestException, forwardRef, Inject, Injectable } from '@nestjs/common';
import { QueryRunner } from 'typeorm';

import { OrganizationRole } from '../../../common/enums/organization-role.enum';
import { MembershipsService } from '../../memberships/memberships.service';
import { Organization } from '../../organizations/entities/organization.entity';
import { BulkRowResult } from '../interfaces/bulk.interfaces';
import { InvitationsImportProcessor } from './invitations-import.processor';

interface MemberRow {
  email: string;
  role?: string;
  language?: string;
}

@Injectable()
export class MembersImportProcessor {
  constructor(
    private readonly invitationsProcessor: InvitationsImportProcessor,
    @Inject(forwardRef(() => MembershipsService))
    private readonly membershipsService: MembershipsService,
  ) {}

  async process(
    rows: MemberRow[],
    organization: Organization,
    inviterId: string,
    upsert: boolean,
    dryRun: boolean,
    queryRunner: QueryRunner,
  ): Promise<BulkRowResult[]> {
    const ownerRowIndex = rows.findIndex((r) => r.role?.trim().toLowerCase() === 'owner');

    if (ownerRowIndex === -1) {
      throw new BadRequestException(
        'Members import requires the organization owner to be included (a row with role "owner")',
      );
    }

    const csvOwnerEmail = rows[ownerRowIndex].email?.toLowerCase().trim();

    if (!csvOwnerEmail) {
      throw new BadRequestException('Owner row is missing an email address');
    }

    const orgMembers = await this.membershipsService.findByOrganization(organization.id);
    const currentOwner = orgMembers.find((m) => m.role === OrganizationRole.OWNER);

    if (!currentOwner) {
      throw new BadRequestException('Organization has no owner — cannot validate members import');
    }

    if (currentOwner.user.email.toLowerCase() !== csvOwnerEmail) {
      throw new BadRequestException(
        `Owner email in CSV ("${csvOwnerEmail}") does not match the current organization owner`,
      );
    }

    return this.invitationsProcessor.process(
      rows,
      organization,
      inviterId,
      upsert,
      dryRun,
      queryRunner,
      true,
    );
  }
}
