import {
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { Form } from '../../forms/entities/form.entity';
import { Tag } from './tag.entity';

@Entity('form_tags')
@Index(['form', 'tag'], { unique: true })
export class FormTag {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(
    () => Form,
    (form) => form.tags,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'formId' })
  form: Form;

  @ManyToOne(
    () => Tag,
    (tag) => tag.formTags,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'tagId' })
  tag: Tag;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
