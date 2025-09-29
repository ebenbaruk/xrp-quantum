declare module 'five-bells-condition' {
  export class Condition {
    serializeUri(): string;
    serializeBinary(): Buffer;
  }

  export class PreimageSha256 {
    constructor();
    setPreimage(preimage: Buffer): void;
    getCondition(): Condition;
    serializeBinary(): Buffer;
  }
}