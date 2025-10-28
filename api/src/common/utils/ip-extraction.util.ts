import { Request } from 'express';

export function extractClientIp(request: Request): string | undefined {
  const forwarded = request.headers['x-forwarded-for'];
  if (forwarded) {
    const ips = (
      typeof forwarded === 'string' ? forwarded : forwarded[0]
    ).split(',');
    const clientIp = ips[0].trim();
    if (clientIp) {
      return stripIpv6Prefix(clientIp);
    }
  }

  const realIp = request.headers['x-real-ip'];
  if (realIp && typeof realIp === 'string') {
    return stripIpv6Prefix(realIp);
  }

  if (request.ip) {
    return stripIpv6Prefix(request.ip);
  }

  const socketIp = request.socket?.remoteAddress;
  if (socketIp) {
    return stripIpv6Prefix(socketIp);
  }

  return undefined;
}

export function stripIpv6Prefix(ip: string | undefined): string | undefined {
  if (!ip) {
    return undefined;
  }

  if (ip.startsWith('::ffff:')) {
    return ip.substring(7);
  }

  return ip;
}
