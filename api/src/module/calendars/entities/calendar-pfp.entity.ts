import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  JoinColumn,
  OneToOne,
  CreateDateColumn,
  AfterLoad,
} from 'typeorm';
import { Calendar } from '@/module/calendars/entities/calendar.entity';

@Entity('calendar_profile_pictures')
export class CalendarPfp {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('bytea', { select: false })
  data: Buffer;

  @Column()
  mimeType: string;

  @Column()
  originalName: string;

  @Column('int')
  size: number;

  @CreateDateColumn()
  createdAt: Date;

  @OneToOne(() => Calendar, (calendar) => calendar.pfp, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'calendar_id' })
  calendar: Calendar;

  url: string | null;

  @AfterLoad()
  generatePfpUrl() {
    const baseUrl = process.env.APP_BASE_URL;

    if (!baseUrl || !this.id || !this.calendar || !this.calendar.organization) {
      this.url = null;
    } else {
      this.url = `${baseUrl}/organizations/${this.calendar.organization.id}/calendars/${this.calendar.id}/pfp/${this.id}`;
    }

    this.calendar = undefined!;
  }
}
