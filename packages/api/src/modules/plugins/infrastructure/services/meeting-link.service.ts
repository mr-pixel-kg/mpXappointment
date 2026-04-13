import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { PluginData } from '../../entities/plugin-data.entity';

@Injectable()
export class MeetingLinkService {
  constructor(
    @InjectRepository(PluginData)
    private readonly pluginDataRepo: Repository<PluginData>,
  ) {}

  async getOnlineMeetingUrl(appointmentId: string): Promise<string | null> {
    const row = await this.pluginDataRepo.findOne({
      where: { appointment: { id: appointmentId }, key: 'onlineMeetingUrl' },
    });
    return typeof row?.value === 'string' ? row.value : null;
  }
}
