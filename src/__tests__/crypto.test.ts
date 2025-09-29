import { QuantumCrypto } from '../crypto';
import { createHash } from 'crypto';

describe('QuantumCrypto', () => {
  describe('generatePaycode', () => {
    it('should generate a valid paycode with all required fields', () => {
      const paycode = QuantumCrypto.generatePaycode();

      expect(paycode).toHaveProperty('id');
      expect(paycode).toHaveProperty('preimage');
      expect(paycode).toHaveProperty('condition');
      expect(paycode).toHaveProperty('hash');
      expect(paycode).toHaveProperty('createdAt');
      expect(paycode).toHaveProperty('used');

      expect(typeof paycode.id).toBe('string');
      expect(typeof paycode.preimage).toBe('string');
      expect(typeof paycode.condition).toBe('string');
      expect(typeof paycode.hash).toBe('string');
      expect(paycode.createdAt).toBeInstanceOf(Date);
      expect(paycode.used).toBe(false);
    });

    it('should generate unique paycodes', () => {
      const paycode1 = QuantumCrypto.generatePaycode();
      const paycode2 = QuantumCrypto.generatePaycode();

      expect(paycode1.id).not.toBe(paycode2.id);
      expect(paycode1.preimage).not.toBe(paycode2.preimage);
      expect(paycode1.hash).not.toBe(paycode2.hash);
    });

    it('should generate 256-bit (64 hex chars) preimages', () => {
      const paycode = QuantumCrypto.generatePaycode();
      expect(paycode.preimage).toHaveLength(64);
      expect(/^[0-9a-f]+$/i.test(paycode.preimage)).toBe(true);
    });

    it('should generate correct SHA-256 hash of preimage', () => {
      const paycode = QuantumCrypto.generatePaycode();
      const expectedHash = createHash('sha256')
        .update(Buffer.from(paycode.preimage, 'hex'))
        .digest('hex');

      expect(paycode.hash).toBe(expectedHash);
    });
  });

  describe('validatePreimage', () => {
    it('should validate correct preimage-hash pairs', () => {
      const paycode = QuantumCrypto.generatePaycode();
      const isValid = QuantumCrypto.validatePreimage(paycode.preimage, paycode.hash);
      expect(isValid).toBe(true);
    });

    it('should reject incorrect preimage-hash pairs', () => {
      const paycode = QuantumCrypto.generatePaycode();
      const wrongPreimage = 'deadbeef'.repeat(8);
      const isValid = QuantumCrypto.validatePreimage(wrongPreimage, paycode.hash);
      expect(isValid).toBe(false);
    });
  });

  describe('createCondition', () => {
    it('should create valid condition URIs', () => {
      const paycode = QuantumCrypto.generatePaycode();
      const condition = QuantumCrypto.createCondition(paycode.preimage);

      expect(typeof condition).toBe('string');
      expect(/^[0-9A-F]+$/.test(condition)).toBe(true);
    });
  });

  describe('createFulfillment', () => {
    it('should create valid fulfillment hex strings', () => {
      const paycode = QuantumCrypto.generatePaycode();
      const fulfillment = QuantumCrypto.createFulfillment(paycode.preimage);

      expect(typeof fulfillment).toBe('string');
      expect(/^[0-9A-F]+$/.test(fulfillment)).toBe(true);
      expect(fulfillment.length).toBeGreaterThan(0);
    });
  });

  describe('usage tracking', () => {
    it('should track used preimages', () => {
      const paycode = QuantumCrypto.generatePaycode();

      expect(QuantumCrypto.isUsed(paycode.preimage)).toBe(false);

      QuantumCrypto.markAsUsed(paycode.preimage);

      expect(QuantumCrypto.isUsed(paycode.preimage)).toBe(true);
    });
  });

  describe('getSecurityLevel', () => {
    it('should return security level description', () => {
      const securityLevel = QuantumCrypto.getSecurityLevel();
      expect(typeof securityLevel).toBe('string');
      expect(securityLevel).toContain('SHA-256');
      expect(securityLevel).toContain('2^128');
    });
  });
});