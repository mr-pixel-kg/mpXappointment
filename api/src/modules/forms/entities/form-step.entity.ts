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
@Index(['stepOrder'])
export class FormStep {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Form, (form) => form.steps, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_id' })
  form: Form;

  @Column({ name: 'step_order', type: 'integer', nullable: false })
  stepOrder: number;

  @Column({ name: 'title', type: 'varchar', length: 255 })
  title: string;

  @Column({ name: 'name', type: 'varchar', length: 255, nullable: true })
  name?: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description?: string;

  @Column({
    name: 'template',
    type: 'enum',
    enum: StepTemplateType,
    nullable: true,
  })
  template?: StepTemplateType;

  @Column({ name: 'config', type: 'jsonb', nullable: true })
  config?: Record<string, any>;

  @OneToMany(() => FormField, (field) => field.step, {
    cascade: ['insert', 'update', 'remove'],
    eager: true,
  })
  fields: FormField[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
