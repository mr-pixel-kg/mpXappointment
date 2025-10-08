import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  JoinColumn,
  OneToOne,
} from 'typeorm';
import { Calendar } from './calendar.entity';
import { User } from '@/modules/users/entities/user.entity';
import { Exclude, Expose } from 'class-transformer';

@Entity('calendar_icons')
export class CalendarIcon {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'file_path' })
  @Exclude()
  filePath: string;

  @Column({ name: 'file_name' })
  fileName: string;

  @Column({ name: 'mime_type' })
  mimeType: string;

  @Column({ name: 'file_size' })
  fileSize: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToOne(() => Calendar, (calendar) => calendar.icon, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'calendar_id' })
  @Exclude()
  calendar: Calendar;

  @ManyToOne(() => User, { eager: false, nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'uploaded_by_id' })
  @Exclude()
  uploadedBy: User;

  @Expose()
  get url(): string {
    if (!this.calendar?.organization?.id || !this.calendar?.id) {
      return '';
    }
    return `${process.env.API_URL}/organizations/${this.calendar.organization.id}/calendars/${this.calendar.id}/icons/${this.id}`;
  }
}
