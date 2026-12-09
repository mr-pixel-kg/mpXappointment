import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { Form } from '../../forms/entities/form.entity';
import { Organization } from '../../organizations/entities/organization.entity';
import { MailTemplateType } from '../enums/mail-template-type.enum';

@Entity('mail_templates')
@Index('UQ_mail_template_form_language', ['organization', 'form', 'templateType', 'language'], {
  unique: true,
  where: '"form_id" IS NOT NULL AND "language" IS NOT NULL',
})
@Index('UQ_mail_template_form_shared', ['organization', 'form', 'templateType'], {
  unique: true,
  where: '"form_id" IS NOT NULL AND "language" IS NULL',
})
@Index('UQ_mail_template_org_language', ['organization', 'templateType', 'language'], {
  unique: true,
  where: '"form_id" IS NULL AND "language" IS NOT NULL',
})
@Index('UQ_mail_template_org_shared', ['organization', 'templateType'], {
  unique: true,
  where: '"form_id" IS NULL AND "language" IS NULL',
})
export class MailTemplate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Organization, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'organization_id',
    foreignKeyConstraintName: 'FK_mail_templates_organization',
  })
  organization: Organization;

  @ManyToOne(() => Form, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_id', foreignKeyConstraintName: 'FK_mail_templates_form' })
  form: Form | null;

  @Column({ type: 'enum', enum: MailTemplateType, enumName: 'mail_template_type_enum' })
  templateType: MailTemplateType;

  @Column({ type: 'varchar', length: 5, nullable: true })
  language: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  subjectTemplate: string | null;

  @Column({ type: 'text' })
  body: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
