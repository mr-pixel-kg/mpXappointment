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

@Entity('appointments')
export class Appointment {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column('timestamp')
    start: Date;

    @Column('timestamp')
    end: Date;

    @ManyToOne(() => Calendar, (calendar) => calendar.appointments, { onDelete: 'CASCADE' })
    @JoinColumn()
    calendar: Calendar;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
