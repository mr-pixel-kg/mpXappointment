// ⬇️ WICHTIG: zuerst mocken, dann erst irgendwas importieren, was crypto nutzt
import { CryptoService } from '@/modules/auth/crypto/crypto.service';

jest.mock('crypto', () => {
  const actual = jest.requireActual('crypto');
  return {
    ...actual,
    // Default-Implementation für Tests: deterministisch
    randomBytes: jest.fn((len: number) => Buffer.alloc(len, 0xab)),
  };
});

import * as crypto from 'crypto'; // nach dem Mock importieren!

describe('CryptoService', () => {
  let service: CryptoService;
  const mockedRandomBytes = crypto.randomBytes as jest.MockedFunction<
    typeof crypto.randomBytes
  >;

  beforeEach(() => {
    service = new CryptoService();
    mockedRandomBytes.mockClear();
    jest.useRealTimers();
  });

  describe('generateSecureToken', () => {
    it('erzeugt standardmäßig 32 Bytes -> 64 hex-Zeichen', () => {
      const token = service.generateSecureToken(); // default 32
      expect(mockedRandomBytes).toHaveBeenCalledWith(32);
      expect(token).toHaveLength(64);
      expect(token).toMatch(/^[0-9a-f]+$/);
    });

    it('erzeugt die gewünschte Länge in Bytes', () => {
      // andere deterministische Füllung nur für diesen Test:
      mockedRandomBytes.mockImplementationOnce((len: number) =>
        Buffer.alloc(len, 0xcd),
      );

      const token = service.generateSecureToken(16);
      expect(mockedRandomBytes).toHaveBeenCalledWith(16);
      expect(token).toHaveLength(32);
      expect(token).toMatch(/^[0-9a-f]+$/);
    });
  });

  describe('generateVerificationToken & generatePasswordResetToken', () => {
    it('delegieren an generateSecureToken(32)', () => {
      const spy = jest
        .spyOn(service, 'generateSecureToken')
        .mockReturnValue('x'.repeat(64));

      const ver = service.generateVerificationToken();
      const reset = service.generatePasswordResetToken();

      expect(spy).toHaveBeenCalledTimes(2);
      expect(spy).toHaveBeenNthCalledWith(1, 32);
      expect(spy).toHaveBeenNthCalledWith(2, 32);
      expect(ver).toHaveLength(64);
      expect(reset).toHaveLength(64);
    });
  });

  describe('hashToken', () => {
    it('hashed ein Token deterministisch mit sha256 (hex)', () => {
      const token = 'abcdef123456';
      const hash = service.hashToken(token);
      expect(hash).toHaveLength(64);
      expect(hash).toMatch(/^[0-9a-f]+$/);
      // gegen reale crypto-Implementierung prüfen:
      expect(hash).toBe(
        crypto.createHash('sha256').update(token).digest('hex'),
      );
    });
  });

  describe('generateTokenExpiry', () => {
    it('setzt Default-Expiry auf 24h in der Zukunft', () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2024-01-01T00:00:00.000Z'));
      const expiry = service.generateTokenExpiry();
      expect(expiry.toISOString()).toBe('2024-01-02T00:00:00.000Z');
    });

    it('respektiert custom Stunden', () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2024-01-01T12:00:00.000Z'));
      const expiry = service.generateTokenExpiry(3);
      expect(expiry.toISOString()).toBe('2024-01-01T15:00:00.000Z');
    });
  });

  describe('isTokenExpired', () => {
    it('true bei Vergangenheit', () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2024-01-01T12:00:00.000Z'));
      expect(service.isTokenExpired(new Date('2024-01-01T11:59:59.999Z'))).toBe(
        true,
      );
    });

    it('false bei Zukunft', () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2024-01-01T12:00:00.000Z'));
      expect(service.isTokenExpired(new Date('2024-01-01T12:00:01.000Z'))).toBe(
        false,
      );
    });
  });
});
