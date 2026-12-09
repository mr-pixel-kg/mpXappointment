import { Logger } from '@nestjs/common';

import type { Appointment } from '../../../../appointments/entities/appointment.entity';
import { AppointmentGroupRole } from '../../../../appointments/enums/appointment-group-role.enum';
import type { Calendar } from '../../../../calendars/entities/calendar.entity';
import { PluginEventType, PluginIdEnum } from '../../../constants/plugin.constants';
import type {
  AppointmentEventData,
  AppointmentGroupEventData,
  PluginEventPayload,
} from '../../../infrastructure/interfaces/event-handler.interface';
import type { PluginContext } from '../../../infrastructure/interfaces/plugin-context.interface';
import type { DiscordWebhookService } from '../services/discord-webhook.service';
import type { DiscordPluginConfig } from '../types/discord.types';
import { DiscordAppointmentHandler } from './discord-appointment.handler';

jest.mock('../utils/embed-builder', () => ({
  buildDiscordPayload: jest.fn().mockReturnValue({ embeds: [] }),
}));

describe('DiscordAppointmentHandler', () => {
  let handler: DiscordAppointmentHandler;
  let webhookService: { sendWebhook: jest.Mock };

  const group = (role: AppointmentGroupRole): AppointmentGroupEventData => ({
    id: 'group-1',
    role,
    title: 'Zoe and Anna',
    hostCalendarId: 'cal-host',
    hostSyncConnected: true,
    memberNames: ['Zoe', 'Anna'],
    participants: [],
  });

  const createPayload = (
    groupData?: AppointmentGroupEventData,
  ): PluginEventPayload<AppointmentEventData> => ({
    eventType: PluginEventType.APPOINTMENT_CREATED,
    timestamp: new Date(),
    organizationId: 'org-1',
    calendarId: 'cal-1',
    data: {
      appointment: { id: 'appointment-1' } as unknown as Appointment,
      calendar: { id: 'cal-1', name: 'Anna' } as unknown as Calendar,
      ...(groupData ? { group: groupData } : {}),
    },
    actor: { type: 'system' },
  });

  const createContext = (config: DiscordPluginConfig): PluginContext<DiscordPluginConfig> =>
    ({
      pluginId: PluginIdEnum.DISCORD,
      organizationId: 'org-1',
      calendarId: 'cal-1',
      config,
      logger: new Logger('test'),
    }) as unknown as PluginContext<DiscordPluginConfig>;

  beforeEach(() => {
    webhookService = { sendWebhook: jest.fn().mockResolvedValue(undefined) };
    handler = new DiscordAppointmentHandler(webhookService as unknown as DiscordWebhookService);
  });

  it('announces standalone and host appointments on the organization webhook', async () => {
    const ctx = createContext({ webhookUrl: 'https://discord.test/org' });

    await handler.handle(createPayload(), ctx);
    await handler.handle(createPayload(group(AppointmentGroupRole.HOST)), ctx);

    expect(webhookService.sendWebhook).toHaveBeenCalledTimes(2);
  });

  it('skips group participants on the organization webhook', async () => {
    const result = await handler.handle(
      createPayload(group(AppointmentGroupRole.PARTICIPANT)),
      createContext({ webhookUrl: 'https://discord.test/org' }),
    );

    expect(result).toEqual({ success: true });
    expect(webhookService.sendWebhook).not.toHaveBeenCalled();
  });

  it('announces group participants on their own calendar webhook', async () => {
    await handler.handle(
      createPayload(group(AppointmentGroupRole.PARTICIPANT)),
      createContext({
        webhookUrl: 'https://discord.test/org',
        calendarWebhookUrl: 'https://discord.test/anna',
      }),
    );

    expect(webhookService.sendWebhook).toHaveBeenCalledWith(
      'https://discord.test/anna',
      expect.anything(),
    );
  });
});
