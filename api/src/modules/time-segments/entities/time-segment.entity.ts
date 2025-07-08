import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    CreateDateColumn,
    UpdateDateColumn,
} from 'typeorm';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import {Exclude} from "class-transformer";

@Entity('time_segments')
export class TimeSegment {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ManyToOne(() => Calendar, (calendar) => calendar.timeSegments, { onDelete: 'CASCADE', eager: false })
    @JoinColumn()
    @Exclude()
    calendar: Calendar;

    @Column('text')
    rrule: string;

    @Column('time')
    startTime: string;

    @Column('time')
    endTime: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
