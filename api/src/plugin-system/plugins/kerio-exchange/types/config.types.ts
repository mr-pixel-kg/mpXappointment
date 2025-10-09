export interface KerioExchangeBaseConfig {
  username: string;
  password: string;
  serverUrl: string;
  timeout?: number;
  maxRetries?: number;
  customUserAgent?: string;
}

export interface KerioExchangeScopedConfig {
  targetMailbox?: string;
  conflictResolution?: 'ignore' | 'error';
}

export interface KerioExchangeResolvedConfig
  extends KerioExchangeBaseConfig,
    KerioExchangeScopedConfig {
  targetMailbox: string;
  conflictResolution: 'ignore' | 'error';
}
