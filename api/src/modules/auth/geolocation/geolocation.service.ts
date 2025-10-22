import { Injectable } from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import axios from 'axios';

export interface LocationInfo {
  city?: string;
  region?: string;
  country?: string;
  countryCode?: string;
  timezone?: string;
  isp?: string;
  latitude?: number;
  longitude?: number;
  postalCode?: string;
}

@Injectable()
export class GeolocationService {
  constructor(
    @InjectPinoLogger(GeolocationService.name)
    private readonly logger: PinoLogger,
  ) {}

  async getLocationFromIp(ip: string): Promise<LocationInfo | null> {
    if (
      !ip ||
      ip === '::1' ||
      ip === '127.0.0.1' ||
      ip.startsWith('192.168.') ||
      ip.startsWith('10.')
    ) {
      return {
        city: 'Local',
        region: 'Development',
        country: 'Local Environment',
        timezone: 'Local',
        isp: 'Local Network',
      };
    }

    try {
      const response = await axios.get(`https://ipapi.co/${ip}/json/`, {
        timeout: 5000,
        headers: {
          'User-Agent': 'MPX Appointment API/1.0',
        },
      });

      if (response.data && response.data.city) {
        return {
          city: response.data.city,
          region: response.data.region,
          country: response.data.country_name,
          countryCode: response.data.country_code,
          timezone: response.data.timezone,
          isp: response.data.org,
          latitude: response.data.latitude,
          longitude: response.data.longitude,
          postalCode: response.data.postal,
        };
      }
    } catch (error) {
      this.logger.warn(`Failed to get location for IP ${ip}: ${error.message}`);
    }

    return null;
  }

  formatLocation(location: LocationInfo | null): string {
    if (!location) {
      return 'Unknown location';
    }

    const parts: string[] = [];
    if (location.city) parts.push(location.city);
    if (location.region) parts.push(location.region);
    if (location.country) parts.push(location.country);

    return parts.length > 0 ? parts.join(', ') : 'Unknown location';
  }
}
