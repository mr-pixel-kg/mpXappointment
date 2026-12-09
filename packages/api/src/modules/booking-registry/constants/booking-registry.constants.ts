export enum BookingInstanceStatus {
  HEALTHY = 'healthy',
  UNHEALTHY = 'unhealthy',
  DEAD = 'dead',
  DEREGISTERED = 'deregistered',
}

export enum BookingInstanceHealth {
  OK = 'ok',
  DEGRADED = 'degraded',
}

export interface BookingInstanceHealthCheck {
  status: 'ok' | 'error';
  message?: string;
}
