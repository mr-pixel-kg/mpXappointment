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
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { Media } from '@/modules/media/entities/media.entity';
import { Exclude } from 'class-transformer';
import slugify from 'slugify';

@Entity('organizations')
@Index(['name'])
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'name', length: 255 })
  name: string;

  @Column({ name: 'slug', length: 255, unique: true })
  slug: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'color', length: 50, nullable: true })
  color?: string;

  @OneToMany(() => Membership, (membership) => membership.organization, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  memberships: Membership[];

  @ManyToOne(() => Media, { eager: true, onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'profile_picture_id' })
  profilePicture?: Media;

  @OneToMany(() => Calendar, (calendar) => calendar.organization)
  @Exclude()
  calendars: Calendar[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @BeforeInsert()
  @BeforeUpdate()
  generateSlug() {
    if (!this.slug && this.name) {
      this.slug = slugify(this.name, { lower: true, strict: true });
    }
  }
}
