import { decrypt, decryptToken, encrypt, encryptToken } from './encryption.util';

const TEST_KEY = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2';

describe('encryption.util', () => {
  describe('encrypt / decrypt', () => {
    it('should encrypt and decrypt a string', () => {
      const plaintext = 'hello world';
      const { ciphertext, iv, tag } = encrypt(plaintext, TEST_KEY);

      expect(ciphertext).not.toBe(plaintext);
      expect(iv).toHaveLength(24);
      expect(tag).toHaveLength(32);

      const decrypted = decrypt(ciphertext, iv, tag, TEST_KEY);
      expect(decrypted).toBe(plaintext);
    });

    it('should produce different ciphertexts for the same plaintext', () => {
      const plaintext = 'same input';
      const result1 = encrypt(plaintext, TEST_KEY);
      const result2 = encrypt(plaintext, TEST_KEY);

      expect(result1.ciphertext).not.toBe(result2.ciphertext);
      expect(result1.iv).not.toBe(result2.iv);
    });

    it('should throw on tampered ciphertext', () => {
      const { ciphertext, iv, tag } = encrypt('data', TEST_KEY);
      const tampered = 'ff' + ciphertext.slice(2);

      expect(() => decrypt(tampered, iv, tag, TEST_KEY)).toThrow();
    });

    it('should throw on wrong key', () => {
      const { ciphertext, iv, tag } = encrypt('data', TEST_KEY);
      const wrongKey = 'b1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2';

      expect(() => decrypt(ciphertext, iv, tag, wrongKey)).toThrow();
    });
  });

  describe('encryptToken / decryptToken', () => {
    it('should round-trip a JSON payload', () => {
      const payload = { userId: 'user-1', secret: 'abc123', exp: 1234567890 };
      const token = encryptToken(payload, TEST_KEY);

      expect(typeof token).toBe('string');
      expect(token).not.toContain('{');

      const decoded = decryptToken<typeof payload>(token, TEST_KEY);
      expect(decoded).toEqual(payload);
    });

    it('should throw on invalid token format', () => {
      expect(() => decryptToken('not-a-valid-token', TEST_KEY)).toThrow();
    });

    it('should throw on tampered token', () => {
      const token = encryptToken({ data: 'test' }, TEST_KEY);
      const tampered = token.slice(0, -4) + 'AAAA';

      expect(() => decryptToken(tampered, TEST_KEY)).toThrow();
    });
  });
});
