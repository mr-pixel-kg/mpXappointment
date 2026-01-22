import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ConfidentialClientApplication,
  type AccountInfo,
  type AuthenticationResult,
} from '@azure/msal-node';

import type { PluginsConfig } from '../../../../../config/plugins.config';

export interface TokenExchangeResult {
  accessToken: string;
  account: AccountInfo | null;
  idTokenClaims: Record<string, unknown>;
  expiresOn: Date | null;
  cache: string;
}

export interface SilentTokenResult {
  accessToken: string;
  expiresOn: Date | null;
  cache: string;
}

@Injectable()
export class MsalService {
  private readonly logger = new Logger(MsalService.name);
  private readonly scopes = ['Calendars.ReadWrite', 'User.Read', 'offline_access'];
  private readonly pluginsConfig: PluginsConfig;

  constructor(private readonly configService: ConfigService) {
    this.pluginsConfig = this.configService.get<PluginsConfig>('plugins')!;
  }

  private get clientId(): string {
    const id = this.pluginsConfig.API_MICROSOFT_CLIENT_ID;
    if (!id) throw new Error('API_MICROSOFT_CLIENT_ID environment variable is not set');
    return id;
  }

  private get clientSecret(): string {
    const secret = this.pluginsConfig.API_MICROSOFT_CLIENT_SECRET;
    if (!secret) throw new Error('API_MICROSOFT_CLIENT_SECRET environment variable is not set');
    return secret;
  }

  private get redirectUri(): string {
    const uri = this.pluginsConfig.API_MICROSOFT_REDIRECT_URI;
    if (!uri) throw new Error('API_MICROSOFT_REDIRECT_URI environment variable is not set');
    return uri;
  }

  private createMsalApp(serializedCache?: string): ConfidentialClientApplication {
    const app = new ConfidentialClientApplication({
      auth: {
        clientId: this.clientId,
        clientSecret: this.clientSecret,
        authority: `https://login.microsoftonline.com/common`,
      },
    });

    if (serializedCache) {
      app.getTokenCache().deserialize(serializedCache);
    }

    return app;
  }

  async getAuthorizationUrl(state: string): Promise<string> {
    const app = this.createMsalApp();

    const authUrl = await app.getAuthCodeUrl({
      scopes: this.scopes,
      redirectUri: this.redirectUri,
      state,
      prompt: 'select_account',
    });

    this.logger.debug(`Generated auth URL with state: ${state.substring(0, 8)}...`);
    return authUrl;
  }

  async exchangeCodeForTokens(code: string): Promise<TokenExchangeResult> {
    const app = this.createMsalApp();

    const result: AuthenticationResult = await app.acquireTokenByCode({
      code,
      scopes: this.scopes,
      redirectUri: this.redirectUri,
    });

    if (!result.accessToken) {
      throw new Error('No access token received from token exchange');
    }

    const cache = app.getTokenCache().serialize();

    this.logger.debug(
      `Token exchange successful for account: ${result.account?.username || 'unknown'}`,
    );

    return {
      accessToken: result.accessToken,
      account: result.account,
      idTokenClaims: (result.idTokenClaims as Record<string, unknown>) || {},
      expiresOn: result.expiresOn,
      cache,
    };
  }
  async acquireTokenSilent(serializedCache: string): Promise<SilentTokenResult> {
    const app = this.createMsalApp(serializedCache);

    const accounts = await app.getTokenCache().getAllAccounts();
    if (!accounts.length) {
      throw new Error('No account found in MSAL cache');
    }

    const result = await app.acquireTokenSilent({
      scopes: this.scopes,
      account: accounts[0],
    });

    if (!result || !result.accessToken) {
      throw new Error('Failed to acquire token silently');
    }

    const cache = app.getTokenCache().serialize();

    this.logger.debug(`Silent token acquisition successful for: ${accounts[0].username}`);

    return {
      accessToken: result.accessToken,
      expiresOn: result.expiresOn,
      cache,
    };
  }
}
