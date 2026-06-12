import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client, type Credentials } from 'google-auth-library';

import type { PluginsConfig } from '../../../../../config/plugins.config';
import type { GoogleOAuthInternalData } from '../types/google-calendar.types';

export interface TokenExchangeResult {
  credentials: Credentials;
  email: string;
}

@Injectable()
export class GoogleAuthService {
  private readonly logger = new Logger(GoogleAuthService.name);
  readonly scopes = [
    'openid',
    'email',
    'https://www.googleapis.com/auth/calendar.events',
    'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
    'https://www.googleapis.com/auth/calendar.freebusy',
  ];
  private readonly pluginsConfig: PluginsConfig;

  constructor(private readonly configService: ConfigService) {
    this.pluginsConfig = this.configService.get<PluginsConfig>('plugins')!;
  }

  private get clientId(): string {
    const id = this.pluginsConfig.API_GOOGLE_CLIENT_ID;
    if (!id) throw new Error('API_GOOGLE_CLIENT_ID environment variable is not set');
    return id;
  }

  private get clientSecret(): string {
    const secret = this.pluginsConfig.API_GOOGLE_CLIENT_SECRET;
    if (!secret) throw new Error('API_GOOGLE_CLIENT_SECRET environment variable is not set');
    return secret;
  }

  private get redirectUri(): string {
    const uri = this.pluginsConfig.API_GOOGLE_REDIRECT_URI;
    if (!uri) throw new Error('API_GOOGLE_REDIRECT_URI environment variable is not set');
    return uri;
  }

  private createOAuthClient(): OAuth2Client {
    return new OAuth2Client({
      clientId: this.clientId,
      clientSecret: this.clientSecret,
      redirectUri: this.redirectUri,
    });
  }

  getAuthorizationUrl(state: string): string {
    const client = this.createOAuthClient();

    const authUrl = client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: true,
      scope: this.scopes,
      state,
    });

    this.logger.debug(`Generated auth URL with state: ${state.substring(0, 8)}...`);
    return authUrl;
  }

  async exchangeCodeForTokens(code: string): Promise<TokenExchangeResult> {
    const client = this.createOAuthClient();

    const { tokens } = await client.getToken(code);

    if (!tokens.refresh_token) {
      throw new Error('No refresh token received from token exchange');
    }

    let email = 'Unknown';
    if (tokens.id_token) {
      const ticket = await client.verifyIdToken({
        idToken: tokens.id_token,
        audience: this.clientId,
      });
      email = ticket.getPayload()?.email ?? email;
    }

    this.logger.debug(`Token exchange successful for account: ${email}`);

    return { credentials: tokens, email };
  }

  createAuthorizedClient(
    internalData: GoogleOAuthInternalData,
    onTokens: (credentials: Credentials) => Promise<void>,
  ): OAuth2Client {
    const client = this.createOAuthClient();

    client.setCredentials({
      refresh_token: internalData.refreshToken,
      access_token: internalData.accessToken ?? undefined,
      expiry_date: internalData.expiryDate ?? undefined,
    });

    client.on('tokens', (credentials) => {
      void onTokens(credentials).catch((error) => {
        this.logger.warn('Failed to persist rotated Google credentials', error);
      });
    });

    return client;
  }

  async revokeTokens(refreshToken: string): Promise<void> {
    try {
      const client = this.createOAuthClient();
      await client.revokeToken(refreshToken);
      this.logger.debug('Google refresh token revoked');
    } catch (error) {
      this.logger.warn('Failed to revoke Google refresh token', error);
    }
  }
}
