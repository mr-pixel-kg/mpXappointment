import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { PluginIdEnum } from '../../constants/plugin.constants';
import { PluginData } from '../../entities/plugin-data.entity';

@Injectable()
export class PluginDataService {
  constructor(
    @InjectRepository(PluginData)
    private readonly repository: Repository<PluginData>,
  ) {}

  async set(
    pluginId: PluginIdEnum,
    appointmentId: string,
    key: string,
    value: unknown,
  ): Promise<void> {
    await this.repository.upsert(
      {
        pluginId,
        appointment: { id: appointmentId },
        key,
        value: value as Record<string, unknown>,
      },
      {
        conflictPaths: { pluginId: true, appointment: true, key: true },
      },
    );
  }

  async get(pluginId: PluginIdEnum, appointmentId: string, key: string): Promise<unknown> {
    const row = await this.repository.findOne({
      where: {
        pluginId,
        appointment: { id: appointmentId },
        key,
      },
    });
    return row?.value ?? null;
  }

  async getAll(pluginId: PluginIdEnum, appointmentId: string): Promise<Record<string, unknown>> {
    const rows = await this.repository.find({
      where: {
        pluginId,
        appointment: { id: appointmentId },
      },
    });
    const result: Record<string, unknown> = {};
    for (const row of rows) {
      result[row.key] = row.value;
    }
    return result;
  }

  async delete(pluginId: PluginIdEnum, appointmentId: string, key?: string): Promise<void> {
    const where: Record<string, unknown> = {
      pluginId,
      appointment: { id: appointmentId },
    };
    if (key) {
      where.key = key;
    }
    await this.repository.delete(where);
  }

  async findByValue(pluginId: PluginIdEnum, key: string, value: unknown): Promise<string | null> {
    const row = await this.repository.findOne({
      where: {
        pluginId,
        key,
        value: value as Record<string, unknown>,
      },
      relations: ['appointment'],
    });
    return row?.appointment?.id ?? null;
  }
}
