import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Appointment, AppointmentStatus } from './entities/appointment.entity';
import { Calendar } from '@/module/calendars/entities/calendar.entity';
import { TimeSegment } from '../time-segments/entities/time-segment.entity';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { TimeSegmentsService } from '../time-segments/time-segments.service';

@Injectable()
export class AppointmentsService {
  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentRepository: Repository<Appointment>,
    @InjectRepository(Calendar)
    private readonly calendarRepository: Repository<Calendar>,
    @InjectRepository(TimeSegment)
    private readonly timeSegmentRepository: Repository<TimeSegment>,
    private readonly timeSegmentsService: TimeSegmentsService,
  ) {}

  async create(
    calendarId: string,
    data: CreateAppointmentDto,
  ): Promise<Appointment> {
    const calendar = await this.calendarRepository.findOne({
      where: { id: calendarId },
    });
    if (!calendar)
      throw new NotFoundException(`Calendar with id ${calendarId} not found`);

    const startDateTime = new Date(data.startDateTime);
    const endDateTime = new Date(data.endDateTime);

    this.validateBasicTimes(startDateTime, endDateTime);
    await this.validateTimeSegmentAvailability(
      calendarId,
      startDateTime,
      endDateTime,
    );
    await this.validateNoAppointmentConflicts(
      calendarId,
      startDateTime,
      endDateTime,
    );

    if (data.attendees?.length) this.validateAttendees(data.attendees);

    const appointment = this.appointmentRepository.create({
      ...data,
      startDateTime,
      endDateTime,
      calendar,
    });

    return this.appointmentRepository.save(appointment);
  }

  async update(
    calendarId: string,
    appointmentId: string,
    data: UpdateAppointmentDto,
  ): Promise<Appointment> {
    const appointment = await this.findOne(calendarId, appointmentId);

    const startDateTime = data.startDateTime
      ? new Date(data.startDateTime)
      : appointment.startDateTime;
    const endDateTime = data.endDateTime
      ? new Date(data.endDateTime)
      : appointment.endDateTime;

    if (data.startDateTime || data.endDateTime) {
      this.validateBasicTimes(startDateTime, endDateTime);
      await this.validateTimeSegmentAvailability(
        calendarId,
        startDateTime,
        endDateTime,
      );
      await this.validateNoAppointmentConflicts(
        calendarId,
        startDateTime,
        endDateTime,
        appointmentId,
      );
    }

    if (data.attendees?.length) this.validateAttendees(data.attendees);

    Object.assign(appointment, {
      ...data,
      startDateTime,
      endDateTime,
    });

    return this.appointmentRepository.save(appointment);
  }

  async findAll(calendarId: string): Promise<Appointment[]> {
    const calendar = await this.calendarRepository.findOne({
      where: { id: calendarId },
    });
    if (!calendar)
      throw new NotFoundException(`Calendar with id ${calendarId} not found`);

    return this.appointmentRepository.find({
      where: { calendar: { id: calendarId } },
      relations: ['calendar'],
      order: { startDateTime: 'ASC' },
    });
  }

  async findOne(
    calendarId: string,
    appointmentId: string,
  ): Promise<Appointment> {
    const appointment = await this.appointmentRepository.findOne({
      where: { id: appointmentId, calendar: { id: calendarId } },
      relations: ['calendar'],
    });
    if (!appointment)
      throw new NotFoundException(
        `Appointment with id ${appointmentId} in calendar ${calendarId} not found`,
      );

    return appointment;
  }

  async remove(calendarId: string, appointmentId: string): Promise<void> {
    const appointment = await this.findOne(calendarId, appointmentId);

    if (
      appointment.status === AppointmentStatus.CONFIRMED &&
      appointment.startDateTime.getTime() - Date.now() < 24 * 60 * 60 * 1000
    ) {
      throw new BadRequestException(
        'Cannot delete confirmed appointments within 24 hours',
      );
    }

    await this.appointmentRepository.delete(appointment.id);
  }

  private validateBasicTimes(startDateTime: Date, endDateTime: Date): void {
    if (startDateTime >= endDateTime)
      throw new BadRequestException('End time must be after start time');
  }

  private async validateTimeSegmentAvailability(
    calendarId: string,
    startDateTime: Date,
    endDateTime: Date,
  ): Promise<void> {
    const calendar = await this.calendarRepository.findOne({
      where: { id: calendarId },
      relations: ['organization'],
    });
    if (!calendar)
      throw new NotFoundException(`Calendar with id ${calendarId} not found`);

    const orgId = calendar.organization.id;

    const startOfDay = new Date(
      Date.UTC(
        startDateTime.getUTCFullYear(),
        startDateTime.getUTCMonth(),
        startDateTime.getUTCDate(),
        0,
        0,
        0,
        0,
      ),
    );

    const endOfDay = new Date(
      Date.UTC(
        endDateTime.getUTCFullYear(),
        endDateTime.getUTCMonth(),
        endDateTime.getUTCDate(),
        23,
        59,
        59,
        999,
      ),
    );

    const availableSegments = await this.timeSegmentsService.getAvailability(
      orgId,
      calendarId,
      startOfDay,
      endOfDay,
    );

    const isWithinSegment = availableSegments.some(
      (segment) =>
        segment.startDateTime.getTime() <= startDateTime.getTime() &&
        segment.endDateTime.getTime() >= endDateTime.getTime(),
    );

    if (!isWithinSegment)
      throw new BadRequestException(
        'Appointment must be scheduled entirely within available time segments',
      );
  }

  private async validateNoAppointmentConflicts(
    calendarId: string,
    startDateTime: Date,
    endDateTime: Date,
    excludeAppointmentId?: string,
  ): Promise<void> {
    const calendar = await this.calendarRepository.findOne({
      where: { id: calendarId },
    });
    if (!calendar)
      throw new NotFoundException(`Calendar with id ${calendarId} not found`);

    const bufferMinutes = calendar.bufferTime || 0;
    const bufferMs = bufferMinutes * 60 * 1000;

    const effectiveStartTime = new Date(startDateTime.getTime() - bufferMs);
    const effectiveEndTime = new Date(endDateTime.getTime() + bufferMs);

    const conflicts = await this.findConflictingAppointments(
      calendarId,
      effectiveStartTime,
      effectiveEndTime,
      excludeAppointmentId,
    );

    if (conflicts.length > 0)
      throw new ConflictException(
        `The requested time slot conflicts with existing appointments or doesn't respect the required ${bufferMinutes} minute buffer between appointments`,
      );
  }

  private async findConflictingAppointments(
    calendarId: string,
    startDateTime: Date,
    endDateTime: Date,
    excludeAppointmentId?: string,
  ): Promise<Appointment[]> {
    const qb = this.appointmentRepository
      .createQueryBuilder('appointment')
      .leftJoin('appointment.calendar', 'calendar')
      .where('calendar.id = :calendarId', { calendarId })
      .andWhere('appointment.status IN (:...statuses)', {
        statuses: [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED],
      })
      .andWhere(
        'appointment.startDateTime < :endDateTime AND appointment.endDateTime > :startDateTime',
        { startDateTime, endDateTime },
      );

    if (excludeAppointmentId)
      qb.andWhere('appointment.id != :excludeId', {
        excludeId: excludeAppointmentId,
      });

    return qb.getMany();
  }

  private validateAttendees(
    attendees: { name: string; email: string }[],
  ): void {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    for (const attendee of attendees) {
      if (!attendee.name?.trim())
        throw new BadRequestException('Attendee name is required');
      if (!attendee.email || !emailRegex.test(attendee.email))
        throw new BadRequestException(
          `Invalid email format for attendee: ${attendee.name}`,
        );
    }
  }
}
