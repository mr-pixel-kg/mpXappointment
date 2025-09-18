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
import { Form } from './form.entity';
import { FormField } from './form-field.entity';
import { StepTemplateType } from '../enums/step-template-type.enum';

@Entity('form_steps')
@Index(['formId'])
@Index(['stepOrder'])
export class FormStep {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'form_id' })
  formId: string;

  @ManyToOne(() => Form, (form) => form.steps, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_id' })
  form: Form;

  @Column({ name: 'step_order', type: 'integer', nullable: false })
  stepOrder: number;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({
    type: 'enum',
    enum: StepTemplateType,
    nullable: true,
  })
  template?: StepTemplateType;

  @Column({ type: 'jsonb', nullable: true })
  config?: Record<string, any>;

  @OneToMany(() => FormField, (field) => field.step, {
    cascade: ['insert', 'update', 'remove'],
    eager: true,
  })
  fields: FormField[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
