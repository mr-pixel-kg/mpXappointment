import { Injectable } from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppointmentPluginSync } from '../entities/appointment-plugin-sync.entity';

@Injectable()
export class AppointmentPluginSyncService {
  constructor(
    @InjectPinoLogger(AppointmentPluginSyncService.name)
    private readonly logger: PinoLogger,
    @InjectRepository(AppointmentPluginSync)
    private readonly syncRepo: Repository<AppointmentPluginSync>,
  ) {}

  async createSync(data: {
    appointmentId: string;
    organizationId: string;
    pluginName: string;
    externalId: string;
    calendarId?: string;
    metadata?: Record<string, any>;
  }): Promise<AppointmentPluginSync> {
    const sync = this.syncRepo.create({
      ...data,
      lastSyncedAt: new Date(),
      syncStatus: 'synced',
    });

    return await this.syncRepo.save(sync);
  }

  async updateSync(
    appointmentId: string,
    pluginName: string,
    organizationId: string,
    updates: {
      externalId?: string;
      syncStatus?: 'synced' | 'failed' | 'pending';
      metadata?: Record<string, any>;
    },
  ): Promise<void> {
    const updateData: any = { lastSyncedAt: new Date() };

    if (updates.externalId !== undefined) {
      updateData.externalId = updates.externalId;
    }
    if (updates.syncStatus !== undefined) {
      updateData.syncStatus = updates.syncStatus;
    }
    if (updates.metadata !== undefined) {
      updateData.metadata = updates.metadata;
    }

    await this.syncRepo.update(
      { appointmentId, pluginName, organizationId },
      updateData,
    );
  }

  async getExternalId(
    appointmentId: string,
    pluginName: string,
    organizationId: string,
  ): Promise<string | null> {
    const sync = await this.syncRepo.findOne({
      where: {
        appointmentId,
        pluginName,
        organizationId,
      },
    });

    return sync?.externalId || null;
  }

  async getSyncRecord(
    appointmentId: string,
    pluginName: string,
    organizationId: string,
  ): Promise<AppointmentPluginSync | null> {
    return await this.syncRepo.findOne({
      where: {
        appointmentId,
        pluginName,
        organizationId,
      },
    });
  }

  async deleteSyncRecord(
    appointmentId: string,
    pluginName: string,
    organizationId: string,
  ): Promise<void> {
    await this.syncRepo.delete({
      appointmentId,
      pluginName,
      organizationId,
    });
  }

  async getAllSyncsForAppointment(
    appointmentId: string,
  ): Promise<AppointmentPluginSync[]> {
    return await this.syncRepo.find({
      where: { appointmentId },
    });
  }

  async deleteAllSyncRecords(
    pluginName: string,
    organizationId: string,
  ): Promise<number> {
    const result = await this.syncRepo.delete({
      pluginName,
      organizationId,
    });

    const deletedCount = result.affected || 0;

    if (deletedCount > 0) {
      this.logger.info(
        `Deleted ${deletedCount} sync records for ${pluginName} in organization ${organizationId}`,
      );
    }

    return deletedCount;
  }

  async markSyncRecordFailed(
    appointmentId: string,
    pluginName: string,
    organizationId: string,
    errorMessage: string,
  ): Promise<void> {
    await this.updateSync(appointmentId, pluginName, organizationId, {
      syncStatus: 'failed',
      metadata: {
        lastError: errorMessage,
        errorAt: new Date().toISOString(),
      },
    });
  }
}
