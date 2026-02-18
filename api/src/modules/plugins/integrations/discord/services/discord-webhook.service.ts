import { Injectable, Logger } from '@nestjs/common';

import type { DiscordWebhookPayload } from '../types/discord.types';

@Injectable()
export class DiscordWebhookService {
  private readonly logger = new Logger(DiscordWebhookService.name);

  async sendWebhook(webhookUrl: string, payload: DiscordWebhookPayload): Promise<void> {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '(no body)');
      throw new Error(`Discord webhook returned ${response.status}: ${body}`);
    }

    this.logger.debug(`Discord webhook delivered successfully to ${this.redactUrl(webhookUrl)}`);
  }

  async testWebhook(webhookUrl: string): Promise<{ ok: boolean; statusCode: number }> {
    try {
      const response = await fetch(webhookUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      });
      return { ok: response.ok, statusCode: response.status };
    } catch {
      return { ok: false, statusCode: 0 };
    }
  }

  private redactUrl(url: string): string {
    try {
      const parsed = new URL(url);
      return `${parsed.protocol}//${parsed.host}/...`;
    } catch {
      return '[invalid url]';
    }
  }
}
