import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { FormStep } from './form-step.entity';
import { FormSubmission } from './form-submission.entity';

export interface FormSettings {
  submitButtonText?: string;
  successMessage?: string;
  theme?: FormTheme;
}

export interface FormTheme {
  background?: string;
  primaryColor?: string;
  borderRadius?: string;
  fontFamily?: string;
}

@Entity('forms')
@Index(['organizationId'])
@Index(['isActive'])
@Index(['isPublished'])
export class Form {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'jsonb', nullable: true })
  settings?: FormSettings;

  @Column('text', { array: true, nullable: true })
  tags?: string[];

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'boolean', default: false })
  isPublished: boolean;

  @Column({ name: 'organization_id' })
  organizationId: string;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @OneToMany(() => FormStep, (step) => step.form, {
    cascade: ['insert', 'update', 'remove'],
    eager: true,
  })
  steps: FormStep[];

  @OneToMany(() => FormSubmission, (submission) => submission.form)
  submissions: FormSubmission[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
