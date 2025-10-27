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
@Index(['fieldOrder'])
export class FormField {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => FormStep, (step) => step.fields, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'step_id' })
  step: FormStep;

  @Column({ name: 'field_order', type: 'integer', nullable: false })
  fieldOrder: number;

  @Column({ name: 'name', type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'label', type: 'varchar', length: 255 })
  label: string;

  @Column({
    name: 'type',
    type: 'enum',
    enum: FieldType,
  })
  type: FieldType;

  @Column({ name: 'required', type: 'boolean', default: false })
  required: boolean;

  @Column({ name: 'options', type: 'jsonb', nullable: true })
  options?: FieldOptions[] | string[];

  @Column({ name: 'default_value', type: 'jsonb', nullable: true })
  defaultValue?: any;

  @Column({ name: 'conditions', type: 'jsonb', nullable: true })
  conditions?: any;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
