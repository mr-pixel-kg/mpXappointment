import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import * as crypto from 'crypto';

import type { AppConfig } from '../../../../../config/app.config';
import { ActiveCalendar } from '../../../../../common/decorators/active-calendar.decorator';
import { Public } from '../../../../auth/decorators/public.decorator';
import { ActiveUser } from '../../../../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../../../../auth/interfaces/active-user.interface';
import { Calendar } from '../../../../calendars/entities/calendar.entity';
import { RequirePermissions } from '../../../../rbac/decorators/require-permissions.decorator';
import { PluginIdEnum } from '../../../constants/plugin.constants';
import { CalendarPluginsService } from '../../../services/calendar-plugins.service';
import type { OAuthStatusData } from '../types/microsoft-calendar.types';
import { MsalService } from '../services/msal.service';

/**
 * In-memory state storage for OAuth CSRF protection.
 *
 * LIMITATION: This in-memory store does NOT work in multi-instance (load-balanced)
 * deployments. The state created on one instance won't be available on another.
 *
 * TODO: For production multi-instance deployments, migrate to Redis-based storage:
 * - Use Redis SET with TTL for state storage
 * - Use Redis GET/DEL for state validation and cleanup
 * - Example: RedisStateService with methods: set(state, data, ttl), get(state), delete(state)
 */
interface OAuthState {
  calendarId: string;
  userId: string;
  createdAt: number;
}

const stateStore = new Map<string, OAuthState>();
const STATE_EXPIRY_MS = 10 * 60 * 1000;

setInterval(() => {
  const now = Date.now();
  for (const [state, data] of stateStore.entries()) {
    if (now - data.createdAt > STATE_EXPIRY_MS) {
      stateStore.delete(state);
    }
  }
}, 60 * 1000);

@ApiTags('Microsoft Calendar OAuth')
@Controller()
export class MicrosoftOAuthController {
  private readonly logger = new Logger(MicrosoftOAuthController.name);

  constructor(
    private readonly msalService: MsalService,
    private readonly calendarPluginsService: CalendarPluginsService,
    private readonly configService: ConfigService,
  ) {}

  private getFrontendUrl(): string {
    const appConfig = this.configService.get<AppConfig>('app');
    return appConfig?.API_WEB_URL || 'http://localhost:5173';
  }

  @Post(
    'organizations/:organizationId/calendars/:calendarId/plugins/microsoft-calendar/oauth/authorize',
  )
  @ApiBearerAuth('access_token')
  @RequirePermissions(['calendar:plugins.manage'])
  @ApiOperation({ summary: 'Get OAuth URL' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Authorization URL and state',
    schema: {
      type: 'object',
      properties: {
        authorizationUrl: { type: 'string' },
        state: { type: 'string' },
      },
    },
  })
  async getAuthorizationUrl(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveUser() user: ActiveUserData,
  ): Promise<{ authorizationUrl: string; state: string }> {
    const state = crypto.randomBytes(32).toString('hex');

    stateStore.set(state, {
      calendarId: calendar.id,
      userId: user.userId,
      createdAt: Date.now(),
    });

    const authorizationUrl = await this.msalService.getAuthorizationUrl(state);

    this.logger.log(
      `OAuth authorization initiated for calendar ${calendar.id} by user ${user.userId}`,
    );

    return { authorizationUrl, state };
  }

  @Get('plugins/microsoft-calendar/oauth/callback')
  @Public()
  @ApiOperation({ summary: 'OAuth callback' })
  @ApiQuery({ name: 'code', description: 'Authorization code from Microsoft' })
  @ApiQuery({ name: 'state', description: 'State parameter for CSRF validation' })
  @ApiQuery({ name: 'error', required: false, description: 'Error code if authorization failed' })
  @ApiQuery({
    name: 'error_description',
    required: false,
    description: 'Error description',
  })
  @ApiResponse({ status: 302, description: 'Redirects to frontend with result' })
  async handleCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') error: string | undefined,
    @Query('error_description') errorDescription: string | undefined,
    @Res() res: Response,
  ): Promise<void> {
    const callbackPath = '/oauth/callback';

    if (error) {
      this.logger.warn(`OAuth error from Microsoft: ${error} - ${errorDescription}`);
      const params = new URLSearchParams({
        error: error,
        error_description: errorDescription || 'Authorization failed',
      });
      res.redirect(`${this.getFrontendUrl()}${callbackPath}?${params.toString()}`);
      return;
    }

    if (!state || !stateStore.has(state)) {
      this.logger.warn('OAuth callback with invalid or missing state');
      const params = new URLSearchParams({
        error: 'invalid_state',
        error_description: 'Invalid or expired state parameter',
      });
      res.redirect(`${this.getFrontendUrl()}${callbackPath}?${params.toString()}`);
      return;
    }

    const stateData = stateStore.get(state)!;
    stateStore.delete(state);

    if (Date.now() - stateData.createdAt > STATE_EXPIRY_MS) {
      this.logger.warn('OAuth callback with expired state');
      const params = new URLSearchParams({
        error: 'expired_state',
        error_description: 'Authorization request has expired',
      });
      res.redirect(`${this.getFrontendUrl()}${callbackPath}?${params.toString()}`);
      return;
    }

    if (!code) {
      this.logger.warn('OAuth callback without authorization code');
      const params = new URLSearchParams({
        error: 'missing_code',
        error_description: 'No authorization code received',
      });
      res.redirect(`${this.getFrontendUrl()}${callbackPath}?${params.toString()}`);
      return;
    }

    try {
      const result = await this.msalService.exchangeCodeForTokens(code);

      const accountEmail =
        result.account?.username ||
        (result.idTokenClaims.preferred_username as string) ||
        (result.idTokenClaims.email as string) ||
        'Unknown';

      const homeAccountId = result.account?.homeAccountId || null;

      const pluginConfig = await this.calendarPluginsService.getPluginConfig(
        stateData.calendarId,
        PluginIdEnum.MICROSOFT_CALENDAR,
      );

      await this.calendarPluginsService.setInternalData(
        stateData.calendarId,
        PluginIdEnum.MICROSOFT_CALENDAR,
        {
          msalCache: result.cache,
          homeAccountId,
        },
      );

      const oauthStatus: OAuthStatusData = {
        email: accountEmail,
        connected: true,
        connectedAt: new Date().toISOString(),
      };
      const existingConfig = pluginConfig.config;
      await this.calendarPluginsService.updatePlugin(
        stateData.calendarId,
        PluginIdEnum.MICROSOFT_CALENDAR,
        stateData.userId,
        {
          config: {
            ...existingConfig,
            oauthStatus,
          },
        },
      );

      this.logger.log(
        `OAuth tokens saved for calendar ${stateData.calendarId}, account: ${accountEmail}`,
      );

      const params = new URLSearchParams({
        success: 'true',
        email: accountEmail,
      });
      res.redirect(`${this.getFrontendUrl()}${callbackPath}?${params.toString()}`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Token exchange failed';
      this.logger.error(`OAuth token exchange failed: ${errorMessage}`, err);

      const params = new URLSearchParams({
        error: 'token_exchange_failed',
        error_description: errorMessage,
      });
      res.redirect(`${this.getFrontendUrl()}${callbackPath}?${params.toString()}`);
    }
  }

  @Delete(
    'organizations/:organizationId/calendars/:calendarId/plugins/microsoft-calendar/oauth/disconnect',
  )
  @ApiBearerAuth('access_token')
  @RequirePermissions(['calendar:plugins.manage'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Disconnect account' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Account disconnected' })
  async disconnect(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveUser() user: ActiveUserData,
  ): Promise<void> {
    await this.calendarPluginsService.clearInternalData(
      calendar.id,
      PluginIdEnum.MICROSOFT_CALENDAR,
    );

    const pluginConfig = await this.calendarPluginsService.getPluginConfig(
      calendar.id,
      PluginIdEnum.MICROSOFT_CALENDAR,
    );
    const { oauthStatus: _, ...restConfig } = pluginConfig.config;

    await this.calendarPluginsService.updatePlugin(
      calendar.id,
      PluginIdEnum.MICROSOFT_CALENDAR,
      user.userId,
      { config: restConfig },
    );

    this.logger.log(
      `Microsoft account disconnected from calendar ${calendar.id} by user ${user.userId}`,
    );
  }
}
