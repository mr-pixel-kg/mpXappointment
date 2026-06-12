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
import { PluginInternalDataService } from '../../../infrastructure/services/plugin-internal-data.service';
import type { OAuthStatusData } from '../types/google-calendar.types';
import { GoogleAuthService } from '../services/google-auth.service';
import { RedisService } from '../../../../../redis/redis.service';

interface OAuthState {
  calendarId: string;
  userId: string;
}

const STATE_PREFIX = 'oauth:google:state:';
const STATE_TTL_SECONDS = 600;

@ApiTags('Google Calendar OAuth')
@Controller()
export class GoogleOAuthController {
  private readonly logger = new Logger(GoogleOAuthController.name);

  constructor(
    private readonly googleAuthService: GoogleAuthService,
    private readonly calendarPluginsService: CalendarPluginsService,
    private readonly pluginInternalDataService: PluginInternalDataService,
    private readonly configService: ConfigService,
    private readonly redisService: RedisService,
  ) {}

  private getFrontendUrl(): string {
    const appConfig = this.configService.get<AppConfig>('app');
    return appConfig?.API_DASHBOARD_URL || 'http://localhost:5173';
  }

  @Post(
    'organizations/:organizationId/calendars/:calendarId/plugins/google-calendar/oauth/authorize',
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

    await this.redisService.setJSON<OAuthState>(
      `${STATE_PREFIX}${state}`,
      { calendarId: calendar.id, userId: user.userId },
      STATE_TTL_SECONDS,
    );

    const authorizationUrl = this.googleAuthService.getAuthorizationUrl(state);

    this.logger.log(
      `OAuth authorization initiated for calendar ${calendar.id} by user ${user.userId}`,
    );

    return { authorizationUrl, state };
  }

  @Get('plugins/google-calendar/oauth/callback')
  @Public()
  @ApiOperation({ summary: 'OAuth callback' })
  @ApiQuery({ name: 'code', description: 'Authorization code from Google' })
  @ApiQuery({ name: 'state', description: 'State parameter for CSRF validation' })
  @ApiQuery({ name: 'error', required: false, description: 'Error code if authorization failed' })
  @ApiResponse({ status: 302, description: 'Redirects to frontend with result' })
  async handleCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') error: string | undefined,
    @Res() res: Response,
  ): Promise<void> {
    const callbackPath = '/oauth/callback';

    if (error) {
      this.logger.warn(`OAuth error from Google: ${error}`);
      const params = new URLSearchParams({
        error,
        error_description: 'Authorization failed',
      });
      res.redirect(`${this.getFrontendUrl()}${callbackPath}?${params.toString()}`);
      return;
    }

    const stateData = state
      ? await this.redisService.getJSON<OAuthState>(`${STATE_PREFIX}${state}`)
      : null;

    if (!state || !stateData) {
      this.logger.warn('OAuth callback with invalid or missing state');
      const params = new URLSearchParams({
        error: 'invalid_state',
        error_description: 'Invalid or expired state parameter',
      });
      res.redirect(`${this.getFrontendUrl()}${callbackPath}?${params.toString()}`);
      return;
    }

    await this.redisService.delete(`${STATE_PREFIX}${state}`);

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
      const result = await this.googleAuthService.exchangeCodeForTokens(code);

      const pluginConfig = await this.calendarPluginsService.getPluginConfig(
        stateData.calendarId,
        PluginIdEnum.GOOGLE_CALENDAR,
      );

      await this.pluginInternalDataService.setCalendarInternalData(
        stateData.calendarId,
        PluginIdEnum.GOOGLE_CALENDAR,
        {
          refreshToken: result.credentials.refresh_token,
          accessToken: result.credentials.access_token ?? null,
          expiryDate: result.credentials.expiry_date ?? null,
          accountEmail: result.email,
        },
      );

      const oauthStatus: OAuthStatusData = {
        email: result.email,
        connected: true,
        connectedAt: new Date().toISOString(),
      };
      const existingConfig = pluginConfig.config;
      await this.calendarPluginsService.updatePlugin(
        stateData.calendarId,
        PluginIdEnum.GOOGLE_CALENDAR,
        stateData.userId,
        {
          config: {
            ...existingConfig,
            oauthStatus,
          },
        },
      );

      this.logger.log(
        `OAuth tokens saved for calendar ${stateData.calendarId}, account: ${result.email}`,
      );

      const params = new URLSearchParams({
        success: 'true',
        email: result.email,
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
    'organizations/:organizationId/calendars/:calendarId/plugins/google-calendar/oauth/disconnect',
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
    const internalData = await this.pluginInternalDataService.getCalendarInternalData(
      calendar.id,
      PluginIdEnum.GOOGLE_CALENDAR,
    );
    const refreshToken = internalData.refreshToken;
    if (typeof refreshToken === 'string' && refreshToken) {
      await this.googleAuthService.revokeTokens(refreshToken);
    }

    await this.pluginInternalDataService.clearCalendarInternalData(
      calendar.id,
      PluginIdEnum.GOOGLE_CALENDAR,
    );

    const pluginConfig = await this.calendarPluginsService.getPluginConfig(
      calendar.id,
      PluginIdEnum.GOOGLE_CALENDAR,
    );
    const { oauthStatus: _, ...restConfig } = pluginConfig.config;

    await this.calendarPluginsService.updatePlugin(
      calendar.id,
      PluginIdEnum.GOOGLE_CALENDAR,
      user.userId,
      { config: restConfig },
    );

    this.logger.log(
      `Google account disconnected from calendar ${calendar.id} by user ${user.userId}`,
    );
  }
}
