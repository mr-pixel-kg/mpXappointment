import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { FormVisibility } from '../../../common/enums/form-visibility.enum';
import { Organization } from '../../organizations/entities/organization.entity';
import { FormTag } from '../../tags/entities/form-tag.entity';
import { FormMember } from './form-member.entity';
import { Media } from '../../media/entities/media.entity';

@Entity('forms')
@Index(['organization.id', 'slug'], { unique: true })
export class Form {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 100 })
  slug: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  browserTitle: string | null;

  @OneToOne(() => Media, { nullable: true, eager: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'favicon_id' })
  favicon: Media | null;

  @Column({ type: 'boolean', default: true })
  stepper: boolean;

  @Column({ type: 'varchar', length: 7, nullable: true })
  color: string | null;

  @Column({
    type: 'enum',
    enum: FormVisibility,
    default: FormVisibility.PRIVATE,
  })
  visibility: FormVisibility;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'jsonb', nullable: true })
  schema: Record<string, unknown> | null;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organizationId' })
  organization: Organization;

  @OneToMany(
    () => FormMember,
    (member) => member.form,
  )
  members: FormMember[];

  @OneToMany(
    () => FormTag,
    (ft) => ft.form,
  )
  tags: FormTag[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
