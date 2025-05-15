import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, LessThan, MoreThan, Not, Repository } from 'typeorm';
import { TimeSegment } from './entities/time-segment.entity';
import { Calendar } from '@/module/calendars/entities/calendar.entity';
import { CreateTimeSegmentDto } from './dto/create-time-segment.dto';
import { UpdateTimeSegmentDto } from './dto/update-time-segment.dto';
import { rrulestr } from 'rrule';

@Injectable()
export class TimeSegmentsService {
    constructor(
        @InjectRepository(TimeSegment)
        private readonly timeSegmentRepository: Repository<TimeSegment>,

        @InjectRepository(Calendar)
        private readonly calendarRepo: Repository<Calendar>,
    ) {}

    private async findCalendar(orgId: string, calendarId: string): Promise<Calendar> {
        const calendar = await this.calendarRepo.findOne({
            where: { id: calendarId, organization: { id: orgId } },
            relations: ['organization'],
        });
        if (!calendar) {
            throw new NotFoundException('Calendar not found for this organization');
        }
        return calendar;
    }

    async create(orgId: string, calendarId: string, dto: CreateTimeSegmentDto): Promise<TimeSegment> {
        const calendar = await this.findCalendar(orgId, calendarId);
        const timeSegment = this.timeSegmentRepository.create({ ...dto, calendar });
        await this.validateAndCheckOverlap(timeSegment);
        return this.timeSegmentRepository.save(timeSegment);
    }

    async findAll(orgId: string, calendarId: string): Promise<TimeSegment[]> {
        await this.findCalendar(orgId, calendarId);
        return this.timeSegmentRepository.find({
            where: { calendar: { id: calendarId } },
            order: { startDateTime: 'ASC' },
        });
    }

    async findOne(orgId: string, calendarId: string, id: string): Promise<TimeSegment> {
        await this.findCalendar(orgId, calendarId);

        const segment = await this.timeSegmentRepository.findOne({
            where: { id, calendar: { id: calendarId } },
            relations: ['calendar'],
        });

        if (!segment) throw new NotFoundException('Time segment not found for this calendar');
        return segment;
    }

    async update(orgId: string, calendarId: string, id: string, dto: UpdateTimeSegmentDto): Promise<TimeSegment> {
        const segment = await this.findOne(orgId, calendarId, id);
        Object.assign(segment, dto);
        await this.validateAndCheckOverlap(segment);
        return this.timeSegmentRepository.save(segment);
    }

    async remove(orgId: string, calendarId: string, id: string): Promise<void> {
        const segment = await this.findOne(orgId, calendarId, id);
        await this.timeSegmentRepository.remove(segment);
    }

    async validateAndCheckOverlap(timeSegment: TimeSegment): Promise<void> {
        this.validateDates(timeSegment);

        if (timeSegment.recurrence) {
            this.validateRecurrence(timeSegment.recurrence);
            await this.checkOverlapForRecurrence(timeSegment);
        } else {
            await this.checkOverlapForOneTime(timeSegment);
        }
    }

    private validateDates(timeSegment: TimeSegment): void {
        if (timeSegment.startDateTime >= timeSegment.endDateTime) {
            throw new BadRequestException('Start time must be before end time');
        }
    }

    private validateRecurrence(recurrence: string): void {
        try {
            rrulestr(recurrence);
        } catch (error) {
            throw new BadRequestException(`Invalid recurrence format: ${error.message}`);
        }
    }

    private async checkOverlapForRecurrence(timeSegment: TimeSegment): Promise<void> {
        const count = await this.timeSegmentRepository.count({
            where: {
                calendar: { id: timeSegment.calendar.id },
                recurrence: Not(IsNull()),
                startDateTime: LessThan(timeSegment.endDateTime),
                endDateTime: MoreThan(timeSegment.startDateTime),
                ...(timeSegment.id ? { id: Not(timeSegment.id) } : {}),
            },
        });

        if (count > 0) {
            throw new BadRequestException('Recurring time segment overlaps with an existing recurring segment');
        }
    }

    private async checkOverlapForOneTime(timeSegment: TimeSegment): Promise<void> {
        const count = await this.timeSegmentRepository.count({
            where: {
                calendar: { id: timeSegment.calendar.id },
                recurrence: IsNull(),
                startDateTime: LessThan(timeSegment.endDateTime),
                endDateTime: MoreThan(timeSegment.startDateTime),
                ...(timeSegment.id ? { id: Not(timeSegment.id) } : {}),
            },
        });

        if (count > 0) {
            throw new BadRequestException('One-time time segment overlaps with an existing one-time segment');
        }
    }
}
