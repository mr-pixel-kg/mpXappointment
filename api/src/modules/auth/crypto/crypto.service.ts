import { Injectable } from '@nestjs/common';
import { randomBytes, createHash } from 'crypto';

@Injectable()
export class CryptoService {
  generateSecureToken(length: number = 32): string {
    return randomBytes(length).toString('hex');
  }

  generateVerificationToken(): string {
    return this.generateSecureToken(32);
  }

  generatePasswordResetToken(): string {
    return this.generateSecureToken(32);
  }

  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  generateTokenExpiry(hours: number = 24): Date {
    return new Date(Date.now() + hours * 60 * 60 * 1000);
  }

  isTokenExpired(expiry: Date): boolean {
    return new Date() > expiry;
  }
}
