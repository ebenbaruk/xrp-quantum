export interface Paycode {
  id: string;
  preimage: string;
  condition: string;
  hash: string;
  createdAt: Date;
  used: boolean;
}

export interface EscrowData {
  escrowId: string;
  owner: string;
  destination: string;
  amount: string;
  condition: string;
  finishAfter?: Date;
  createdAt: Date;
  status: 'created' | 'finished' | 'expired';
}

export interface QuantumPayment {
  paycode: Paycode;
  escrow: EscrowData;
  transactionHash?: string;
}

export interface DemoConfig {
  testnetUrl: string;
  senderWallet: {
    seed: string;
    address: string;
  };
  receiverWallet: {
    seed: string;
    address: string;
  };
}