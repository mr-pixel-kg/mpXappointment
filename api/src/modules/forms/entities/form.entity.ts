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
@Index(['isActive'])
@Index(['isPublished'])
export class Form {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'name', type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description?: string;

  @Column({ name: 'settings', type: 'jsonb', nullable: true })
  settings?: FormSettings;

  @Column('text', { name: 'tags', array: true, nullable: true })
  tags?: string[];

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'is_published', type: 'boolean', default: false })
  isPublished: boolean;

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

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
