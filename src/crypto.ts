import { createHash, randomBytes } from 'crypto';
import * as cc from 'five-bells-condition';
import { Paycode } from './types';

export class QuantumCrypto {
  private static usedPreimages: Set<string> = new Set();

  static generatePaycode(): Paycode {
    const preimage = randomBytes(32);
    const preimageHex = preimage.toString('hex');

    if (this.usedPreimages.has(preimageHex)) {
      return this.generatePaycode();
    }

    const hash = createHash('sha256').update(preimage).digest('hex');
    const fulfillment = new cc.PreimageSha256();
    fulfillment.setPreimage(preimage);
    const condition = fulfillment.getCondition();

    const paycode: Paycode = {
      id: `qp_${Date.now()}_${randomBytes(4).toString('hex')}`,
      preimage: preimageHex,
      condition: condition.serializeBinary().toString('hex').toUpperCase(),
      hash,
      createdAt: new Date(),
      used: false
    };

    return paycode;
  }

  static validatePreimage(preimage: string, expectedHash: string): boolean {
    const hash = createHash('sha256').update(Buffer.from(preimage, 'hex')).digest('hex');
    return hash === expectedHash;
  }

  static createCondition(preimage: string): string {
    const preimageBuffer = Buffer.from(preimage, 'hex');
    const fulfillment = new cc.PreimageSha256();
    fulfillment.setPreimage(preimageBuffer);
    const condition = fulfillment.getCondition();
    return condition.serializeBinary().toString('hex').toUpperCase();
  }

  static createFulfillment(preimage: string): string {
    const preimageBuffer = Buffer.from(preimage, 'hex');
    const fulfillment = new cc.PreimageSha256();
    fulfillment.setPreimage(preimageBuffer);
    return fulfillment.serializeBinary().toString('hex').toUpperCase();
  }

  static markAsUsed(preimage: string): void {
    this.usedPreimages.add(preimage);
  }

  static isUsed(preimage: string): boolean {
    return this.usedPreimages.has(preimage);
  }

  static getSecurityLevel(): string {
    return "SHA-256 preimage resistance: ~2^128 operations against quantum adversary";
  }
}