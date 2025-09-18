import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { FormStep } from './form-step.entity';
import { FieldType } from '../enums/field-type.enum';

export interface FieldOptions {
  label: string;
  value: string | number | boolean;
}

@Entity('form_fields')
@Index(['stepId'])
@Index(['fieldOrder'])
export class FormField {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'step_id' })
  stepId: string;

  @ManyToOne(() => FormStep, (step) => step.fields, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'step_id' })
  step: FormStep;

  @Column({ name: 'field_order', type: 'integer', nullable: false })
  fieldOrder: number;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255 })
  label: string;

  @Column({
    type: 'enum',
    enum: FieldType,
  })
  type: FieldType;

  @Column({ type: 'boolean', default: false })
  required: boolean;

  @Column({ type: 'jsonb', nullable: true })
  options?: FieldOptions[] | string[];

  @Column({ type: 'jsonb', nullable: true })
  defaultValue?: any;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
