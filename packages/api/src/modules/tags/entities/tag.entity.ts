import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { Organization } from '../../organizations/entities/organization.entity';
import { TagScope } from '../enums/tag-scope.enum';
import { CalendarTag } from './calendar-tag.entity';
import { FormTag } from './form-tag.entity';

@Entity('tags')
@Index(['organization', 'name'], { unique: true })
@Index(['organization', 'isGroup', 'position'])
export class Tag {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 7, nullable: true })
  color: string | null;

  @Column({ type: 'enum', enum: TagScope, nullable: true, default: null })
  scope: TagScope | null;

  @Column({ type: 'boolean', default: false })
  isGroup: boolean;

  @Column({ type: 'int', default: 0 })
  position: number;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organizationId' })
  organization: Organization;

  @OneToMany(
    () => CalendarTag,
    (ct) => ct.tag,
  )
  calendarTags: CalendarTag[];

  @OneToMany(
    () => FormTag,
    (ft) => ft.tag,
  )
  formTags: FormTag[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
