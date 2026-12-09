import { BadRequestException, forwardRef, Inject, Injectable, Logger } from '@nestjs/common';
import { QueryRunner } from 'typeorm';

import { FormRole } from '../../../common/enums/form-role.enum';
import { FormVisibility } from '../../../common/enums/form-visibility.enum';
import { Form } from '../../forms/entities/form.entity';
import { FormMember } from '../../forms/entities/form-member.entity';
import { Organization } from '../../organizations/entities/organization.entity';
import { OrganizationQuotaService } from '../../organizations/services/organization-quota.service';
import { SlugRedirectSegment } from '../../redirects/entities/slug-redirect.entity';
import { SlugRedirectsService } from '../../redirects/slug-redirects.service';
import { BulkRowResult, BulkRowStatus } from '../interfaces/bulk.interfaces';
import { MemberResolverService } from '../services/member-resolver.service';

interface FormRow {
  name: string;
  slug?: string;
  description?: string;
  color?: string;
  visibility?: string;
  isActive?: string;
  schema?: string;
  owner: string;
  editors?: string;
  viewers?: string;
}

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

@Injectable()
export class FormsImportProcessor {
  private readonly logger = new Logger(FormsImportProcessor.name);

  constructor(
    private readonly memberResolverService: MemberResolverService,
    @Inject(forwardRef(() => OrganizationQuotaService))
    private readonly quotaService: OrganizationQuotaService,
    private readonly slugRedirectsService: SlugRedirectsService,
  ) {}

  async process(
    rows: FormRow[],
    organization: Organization,
    upsert: boolean,
    dryRun: boolean,
    queryRunner: QueryRunner,
  ): Promise<BulkRowResult[]> {
    const results: BulkRowResult[] = [];
    const errors: string[] = [];
    const slugsSeen = new Set<string>();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;

      if (!row.name?.trim()) {
        errors.push(`Row ${rowNum}: name is required`);
      } else if (row.name.trim().length > 100) {
        errors.push(`Row ${rowNum}: name exceeds 100 characters`);
      }

      if (!row.owner?.trim()) {
        errors.push(`Row ${rowNum}: owner is required`);
      }

      if (row.color?.trim() && !HEX_COLOR_REGEX.test(row.color.trim())) {
        errors.push(`Row ${rowNum}: invalid color format "${row.color}" (expected #RRGGBB)`);
      }

      if (row.visibility?.trim()) {
        const vis = row.visibility.trim().toLowerCase();
        if (!Object.values(FormVisibility).includes(vis as FormVisibility)) {
          errors.push(`Row ${rowNum}: invalid visibility "${row.visibility}"`);
        }
      }

      if (row.slug?.trim()) {
        const slug = row.slug.trim().toLowerCase();
        if (slugsSeen.has(slug)) {
          errors.push(`Row ${rowNum}: duplicate slug "${slug}" in CSV`);
        }
        slugsSeen.add(slug);
      }

      if (row.schema?.trim()) {
        try {
          JSON.parse(row.schema.trim());
        } catch {
          errors.push(`Row ${rowNum}: invalid JSON in schema column`);
        }
      }

      if (row.owner?.trim()) {
        try {
          await this.memberResolverService.resolve(
            row.owner.trim(),
            organization.id,
            `Row ${rowNum} owner`,
          );
        } catch (e) {
          errors.push(e instanceof Error ? e.message : `Row ${rowNum}: invalid owner`);
        }
      }

      if (row.editors?.trim()) {
        try {
          await this.memberResolverService.resolveMultiple(
            row.editors,
            organization.id,
            `Row ${rowNum} editors`,
          );
        } catch (e) {
          errors.push(e instanceof Error ? e.message : `Row ${rowNum}: invalid editors`);
        }
      }

      if (row.viewers?.trim()) {
        try {
          if (row.viewers.trim().toLowerCase() !== 'all') {
            await this.memberResolverService.resolveMultiple(
              row.viewers,
              organization.id,
              `Row ${rowNum} viewers`,
            );
          }
        } catch (e) {
          errors.push(e instanceof Error ? e.message : `Row ${rowNum}: invalid viewers`);
        }
      }
    }

    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }

    let newCount = 0;
    for (const row of rows) {
      if (row.slug?.trim()) {
        const existing = await queryRunner.manager.findOne(Form, {
          where: { organization: { id: organization.id }, slug: row.slug.trim().toLowerCase() },
        });
        if (!existing) newCount++;
      } else {
        newCount++;
      }
    }

    if (newCount > 0) {
      const canAdd = await this.quotaService.canAddForm(organization.id);
      if (!canAdd) {
        throw new BadRequestException(
          `Form quota exceeded. Cannot create ${newCount} new form(s).`,
        );
      }
    }

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      const name = row.name.trim();
      const slug = row.slug?.trim().toLowerCase() || this.generateSlug(name);
      const owner = await this.memberResolverService.resolve(
        row.owner.trim(),
        organization.id,
        'owner',
      );

      const existing = await queryRunner.manager.findOne(Form, {
        where: { organization: { id: organization.id }, slug },
        relations: ['members', 'members.user'],
      });

      if (dryRun) {
        if (existing && !upsert) {
          results.push({
            row: rowNum,
            status: BulkRowStatus.SKIPPED,
            identifier: slug,
            resourceId: existing.id,
            reason: 'Form with this slug already exists',
          });
        } else {
          results.push({
            row: rowNum,
            status: existing ? BulkRowStatus.UPDATED : BulkRowStatus.CREATED,
            identifier: slug,
            resourceId: existing?.id,
          });
        }
        continue;
      }

      if (existing && upsert) {
        const parsedSchema = row.schema?.trim()
          ? (JSON.parse(row.schema.trim()) as Record<string, unknown>)
          : undefined;

        await queryRunner.manager
          .createQueryBuilder()
          .update(Form)
          .set({
            name,
            description: row.description?.trim() || existing.description,
            color: row.color?.trim() || existing.color,
            visibility: row.visibility?.trim()
              ? (row.visibility.trim().toLowerCase() as FormVisibility)
              : existing.visibility,
            isActive: row.isActive?.trim()
              ? row.isActive.trim().toLowerCase() === 'true'
              : existing.isActive,
            ...(parsedSchema !== undefined && { schema: parsedSchema }),
          })
          .where('id = :id', { id: existing.id })
          .execute();

        await this.reconcileMembers(queryRunner, existing, owner, row, organization.id);

        results.push({
          row: rowNum,
          status: BulkRowStatus.UPDATED,
          identifier: slug,
          resourceId: existing.id,
        });
      } else if (existing && !upsert) {
        results.push({
          row: rowNum,
          status: BulkRowStatus.SKIPPED,
          identifier: slug,
          resourceId: existing.id,
          reason: 'Form with this slug already exists',
        });
      } else {
        const form = queryRunner.manager.create(Form, {
          name,
          slug,
          description: row.description?.trim() || null,
          color: row.color?.trim() || null,
          visibility: row.visibility?.trim()
            ? (row.visibility.trim().toLowerCase() as FormVisibility)
            : FormVisibility.PRIVATE,
          isActive: row.isActive?.trim() ? row.isActive.trim().toLowerCase() === 'true' : true,
          schema: row.schema?.trim()
            ? (JSON.parse(row.schema.trim()) as Record<string, unknown>)
            : null,
          organization: { id: organization.id },
        });
        const savedForm = await queryRunner.manager.save(Form, form);
        await this.slugRedirectsService.claimSlug(
          { segment: SlugRedirectSegment.BOOKING_FORM, organizationId: organization.id },
          slug,
          queryRunner.manager,
        );

        await queryRunner.manager.save(
          FormMember,
          queryRunner.manager.create(FormMember, {
            form: savedForm,
            user: owner.user,
            role: FormRole.OWNER,
          }),
        );

        if (row.editors?.trim()) {
          const editors = await this.memberResolverService.resolveMultiple(
            row.editors,
            organization.id,
            'editors',
          );
          for (const editor of editors) {
            if (editor.user.id === owner.user.id) continue;
            await queryRunner.manager.save(
              FormMember,
              queryRunner.manager.create(FormMember, {
                form: savedForm,
                user: editor.user,
                role: FormRole.EDITOR,
              }),
            );
          }
        }

        if (row.viewers?.trim()) {
          await this.addViewers(
            queryRunner,
            savedForm,
            row.viewers,
            organization.id,
            owner.user.id,
          );
        }

        results.push({
          row: rowNum,
          status: BulkRowStatus.CREATED,
          identifier: slug,
          resourceId: savedForm.id,
        });
      }
    }

    return results;
  }

  private async reconcileMembers(
    queryRunner: QueryRunner,
    form: Form,
    owner: { user: { id: string } },
    row: FormRow,
    organizationId: string,
  ): Promise<void> {
    const existingOwner = form.members.find((m) => m.role === FormRole.OWNER);

    if (existingOwner && existingOwner.user.id !== owner.user.id) {
      await queryRunner.manager.update(FormMember, existingOwner.id, {
        user: { id: owner.user.id },
      });
    } else if (!existingOwner) {
      await queryRunner.manager.save(
        FormMember,
        queryRunner.manager.create(FormMember, {
          form,
          user: { id: owner.user.id },
          role: FormRole.OWNER,
        }),
      );
    }

    if (row.editors?.trim()) {
      const editors = await this.memberResolverService.resolveMultiple(
        row.editors,
        organizationId,
        'editors',
      );
      for (const editor of editors) {
        if (editor.user.id === owner.user.id) continue;
        const existing = form.members.find((m) => m.user.id === editor.user.id);
        if (!existing) {
          await queryRunner.manager.save(
            FormMember,
            queryRunner.manager.create(FormMember, {
              form,
              user: editor.user,
              role: FormRole.EDITOR,
            }),
          );
        } else if (existing.role !== FormRole.EDITOR) {
          await queryRunner.manager.update(FormMember, existing.id, {
            role: FormRole.EDITOR,
          });
        }
      }
    }

    if (row.viewers?.trim()) {
      await this.addViewers(queryRunner, form, row.viewers, organizationId, owner.user.id);
    }
  }

  private async addViewers(
    queryRunner: QueryRunner,
    form: Form,
    viewersValue: string,
    organizationId: string,
    ownerUserId: string,
  ): Promise<void> {
    let viewers: { user: { id: string } }[];

    if (viewersValue.trim().toLowerCase() === 'all') {
      const allMembers = await this.memberResolverService.resolveAllMembers(organizationId);
      viewers = allMembers.filter((m) => m.user.id !== ownerUserId);
    } else {
      const resolved = await this.memberResolverService.resolveMultiple(
        viewersValue,
        organizationId,
        'viewers',
      );
      viewers = resolved.filter((r) => r.user.id !== ownerUserId);
    }

    for (const viewer of viewers) {
      const existing = await queryRunner.manager.findOne(FormMember, {
        where: { form: { id: form.id }, user: { id: viewer.user.id } },
      });
      if (!existing) {
        await queryRunner.manager.save(
          FormMember,
          queryRunner.manager.create(FormMember, {
            form,
            user: { id: viewer.user.id },
            role: FormRole.VIEWER,
          }),
        );
      }
    }
  }

  private generateSlug(name: string): string {
    return (
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'form'
    );
  }
}
