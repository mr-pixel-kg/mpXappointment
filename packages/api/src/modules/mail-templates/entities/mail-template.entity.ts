import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { Form } from '../../forms/entities/form.entity';
import { Organization } from '../../organizations/entities/organization.entity';
import { MailTemplateType } from '../enums/mail-template-type.enum';

@Entity('mail_templates')
export class MailTemplate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @ManyToOne(() => Form, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_id' })
  form: Form | null;

  @Column({ type: 'enum', enum: MailTemplateType })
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
