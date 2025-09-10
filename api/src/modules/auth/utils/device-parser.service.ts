import { Injectable } from '@nestjs/common';

export interface DeviceInfo {
  browser?: string;
  browserVersion?: string;
  os?: string;
  osVersion?: string;
  device?: string;
  deviceType?: 'desktop' | 'mobile' | 'tablet' | 'unknown';
}

@Injectable()
export class DeviceParserService {
  parseUserAgent(userAgent?: string): DeviceInfo {
    if (!userAgent) {
      return { deviceType: 'unknown' };
    }

    const deviceInfo: DeviceInfo = {
      deviceType: 'unknown',
    };

    if (userAgent.includes('Chrome')) {
      deviceInfo.browser = 'Chrome';
      const match = userAgent.match(/Chrome\/([0-9]+\.[0-9]+)/);
      deviceInfo.browserVersion = match ? match[1] : undefined;
    } else if (userAgent.includes('Firefox')) {
      deviceInfo.browser = 'Firefox';
      const match = userAgent.match(/Firefox\/([0-9]+\.[0-9]+)/);
      deviceInfo.browserVersion = match ? match[1] : undefined;
    } else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
      deviceInfo.browser = 'Safari';
      const match = userAgent.match(/Version\/([0-9]+\.[0-9]+)/);
      deviceInfo.browserVersion = match ? match[1] : undefined;
    } else if (userAgent.includes('Edge')) {
      deviceInfo.browser = 'Edge';
      const match = userAgent.match(/Edge\/([0-9]+\.[0-9]+)/);
      deviceInfo.browserVersion = match ? match[1] : undefined;
    }

    if (userAgent.includes('Windows')) {
      deviceInfo.os = 'Windows';
      if (userAgent.includes('Windows NT 10.0')) {
        deviceInfo.osVersion = '10';
      } else if (userAgent.includes('Windows NT 6.3')) {
        deviceInfo.osVersion = '8.1';
      } else if (userAgent.includes('Windows NT 6.1')) {
        deviceInfo.osVersion = '7';
      }
    } else if (userAgent.includes('Macintosh')) {
      deviceInfo.os = 'macOS';
      const match = userAgent.match(/Mac OS X ([0-9_]+)/);
      if (match) {
        deviceInfo.osVersion = match[1].replace(/_/g, '.');
      }
    } else if (userAgent.includes('Linux')) {
      deviceInfo.os = 'Linux';
    } else if (userAgent.includes('Android')) {
      deviceInfo.os = 'Android';
      const match = userAgent.match(/Android ([0-9.]+)/);
      deviceInfo.osVersion = match ? match[1] : undefined;
    } else if (userAgent.includes('iPhone') || userAgent.includes('iPad')) {
      deviceInfo.os = 'iOS';
      const match = userAgent.match(/OS ([0-9_]+)/);
      if (match) {
        deviceInfo.osVersion = match[1].replace(/_/g, '.');
      }
    }

    if (userAgent.includes('Mobile') || userAgent.includes('iPhone')) {
      deviceInfo.deviceType = 'mobile';
    } else if (userAgent.includes('iPad') || userAgent.includes('Tablet')) {
      deviceInfo.deviceType = 'tablet';
    } else {
      deviceInfo.deviceType = 'desktop';
    }

    if (userAgent.includes('iPhone')) {
      deviceInfo.device = 'iPhone';
    } else if (userAgent.includes('iPad')) {
      deviceInfo.device = 'iPad';
    } else if (userAgent.includes('Android')) {
      const match = userAgent.match(/\(([^)]+)\)/);
      if (match) {
        deviceInfo.device = match[1].split(';')[0];
      }
    }

    return deviceInfo;
  }

  formatDeviceInfo(deviceInfo: DeviceInfo): string {
    const parts: string[] = [];

    if (deviceInfo.browser) {
      let browserString = deviceInfo.browser;
      if (deviceInfo.browserVersion) {
        browserString += ` ${deviceInfo.browserVersion}`;
      }
      parts.push(browserString);
    }

    if (deviceInfo.os) {
      let osString = deviceInfo.os;
      if (deviceInfo.osVersion) {
        osString += ` ${deviceInfo.osVersion}`;
      }
      parts.push(`on ${osString}`);
    }

    if (deviceInfo.device && deviceInfo.deviceType !== 'desktop') {
      parts.push(`(${deviceInfo.device})`);
    } else if (deviceInfo.deviceType !== 'desktop') {
      parts.push(`(${deviceInfo.deviceType})`);
    }

    return parts.length > 0 ? parts.join(' ') : 'Unknown device';
  }
}
