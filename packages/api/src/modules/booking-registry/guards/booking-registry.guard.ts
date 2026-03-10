import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'node:crypto';
import { Request } from 'express';

import { BookingRegistryConfig } from '../../../config/booking-registry.config';

function safeCompare(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) return false;
  return timingSafeEqual(aBuf, bBuf);
}

@Injectable()
export class BookingRegistryGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const config = this.configService.get<BookingRegistryConfig>('bookingRegistry');

    if (!config?.API_BOOKING_REGISTRY_ENABLED) {
      throw new ServiceUnavailableException('Booking registry is disabled');
    }

    const request = context.switchToHttp().getRequest<Request>();
    const secret = request.headers['x-booking-registry-secret'] as string | undefined;

    if (!secret || !safeCompare(secret, config.API_BOOKING_REGISTRY_SECRET)) {
      throw new UnauthorizedException('Invalid booking registry secret');
    }

    return true;
  }
}
