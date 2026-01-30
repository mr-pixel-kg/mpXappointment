export const STATUS_PROVIDER_TOKEN = 'STATUS_PROVIDER';

export enum StatusProviderType {
  UPTIME_KUMA = 'uptime-kuma',
}

export const CACHE_KEYS = {
  STATUS_SUMMARY: 'status:summary',
  MONITORS: 'status:monitors',
  MONITOR: 'status:monitor:',
  INCIDENTS: 'status:incidents',
  MAINTENANCES: 'status:maintenances',
  HEARTBEATS: 'status:heartbeats',
  HEARTBEATS_BY_MONITOR: 'status:heartbeats:',
} as const;
