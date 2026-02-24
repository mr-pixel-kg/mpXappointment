import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

import { RequestMetadata } from '../../sessions/interfaces/request-metadata.interface';
import { parseUserAgent } from '../utils/user-agent-parser.util';

export const GetRequestMetadata = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): RequestMetadata => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const userAgent = request.headers['user-agent'];
    const parsed = parseUserAgent(userAgent);

    const forwardedFor = request.headers['x-forwarded-for'];
    const realIp = request.headers['x-real-ip'];
    let ipAddress = request.ip;

    if (forwardedFor) {
      ipAddress = Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor.split(',')[0].trim();
    } else if (realIp) {
      ipAddress = Array.isArray(realIp) ? realIp[0] : realIp;
    }

    return {
      ipAddress,
      userAgent,
      device: parsed.device,
      browser: parsed.browser,
      os: parsed.os,
    };
  },
);
