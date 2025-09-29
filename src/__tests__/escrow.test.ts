import { QuantumEscrow } from '../escrow';
import { QuantumCrypto } from '../crypto';
import { Wallet } from 'xrpl';

// Mock XRPL to avoid actual network calls in tests
jest.mock('xrpl', () => ({
  ...jest.requireActual('xrpl'),
  Client: jest.fn().mockImplementation(() => ({
    connect: jest.fn().mockResolvedValue(undefined),
    disconnect: jest.fn().mockResolvedValue(undefined),
    isConnected: jest.fn().mockReturnValue(true),
    autofill: jest.fn().mockImplementation((tx) => Promise.resolve(tx)),
    submitAndWait: jest.fn().mockResolvedValue({
      result: {
        hash: 'mock-tx-hash',
        Sequence: 12345,
        meta: {
          TransactionResult: 'tesSUCCESS'
        }
      }
    }),
    request: jest.fn().mockImplementation(({ command }) => {
      if (command === 'ledger_entry') {
        return Promise.resolve({
          result: {
            node: {
              Amount: '1000000',
              Condition: 'mock-condition'
            }
          }
        });
      }
      if (command === 'account_info') {
        return Promise.resolve({
          result: {
            account_data: {
              Balance: '10000000'
            }
          }
        });
      }
    })
  }))
}));

describe('QuantumEscrow', () => {
  let escrowManager: QuantumEscrow;
  let mockSender: Wallet;
  let mockReceiver: Wallet;

  beforeEach(() => {
    escrowManager = new QuantumEscrow();
    mockSender = Wallet.generate();
    mockReceiver = Wallet.generate();
  });

  describe('connection management', () => {
    it('should connect and disconnect from XRPL', async () => {
      await expect(escrowManager.connect()).resolves.not.toThrow();
      await expect(escrowManager.disconnect()).resolves.not.toThrow();
    });
  });

  describe('createQuantumPayment', () => {
    it('should create a quantum payment successfully', async () => {
      await escrowManager.connect();
      const paycode = QuantumCrypto.generatePaycode();

      const quantumPayment = await escrowManager.createQuantumPayment(
        mockSender,
        mockReceiver.address,
        1,
        paycode
      );

      expect(quantumPayment).toHaveProperty('paycode');
      expect(quantumPayment).toHaveProperty('escrow');
      expect(quantumPayment).toHaveProperty('transactionHash');

      expect(quantumPayment.escrow.owner).toBe(mockSender.address);
      expect(quantumPayment.escrow.destination).toBe(mockReceiver.address);
      expect(quantumPayment.escrow.amount).toBe('1');
      expect(quantumPayment.escrow.condition).toBe(paycode.condition);
      expect(quantumPayment.escrow.status).toBe('created');
    });

    it('should throw error when client not connected', async () => {
      const paycode = QuantumCrypto.generatePaycode();

      // Override isConnected to return false
      escrowManager['client'].isConnected = jest.fn().mockReturnValue(false);

      await expect(
        escrowManager.createQuantumPayment(mockSender, mockReceiver.address, 1, paycode)
      ).rejects.toThrow('Client not connected');
    });
  });

  describe('finishQuantumPayment', () => {
    it('should finish quantum payment successfully', async () => {
      await escrowManager.connect();
      const paycode = QuantumCrypto.generatePaycode();

      const txHash = await escrowManager.finishQuantumPayment(
        mockReceiver,
        12345,
        mockSender.address,
        paycode
      );

      expect(typeof txHash).toBe('string');
      expect(paycode.used).toBe(true);
    });

    it('should throw error for already used paycode', async () => {
      await escrowManager.connect();
      const paycode = QuantumCrypto.generatePaycode();
      paycode.used = true;

      await expect(
        escrowManager.finishQuantumPayment(mockReceiver, 12345, mockSender.address, paycode)
      ).rejects.toThrow('Paycode has already been used');
    });

    it('should throw error when client not connected', async () => {
      const paycode = QuantumCrypto.generatePaycode();

      // Override isConnected to return false
      escrowManager['client'].isConnected = jest.fn().mockReturnValue(false);

      await expect(
        escrowManager.finishQuantumPayment(mockReceiver, 12345, mockSender.address, paycode)
      ).rejects.toThrow('Client not connected');
    });
  });

  describe('getEscrowInfo', () => {
    it('should retrieve escrow information', async () => {
      await escrowManager.connect();

      const escrowInfo = await escrowManager.getEscrowInfo('rMockAddress', 12345);

      expect(escrowInfo).toHaveProperty('Amount');
      expect(escrowInfo).toHaveProperty('Condition');
    });
  });

  describe('getAccountBalance', () => {
    it('should retrieve account balance', async () => {
      await escrowManager.connect();

      const balance = await escrowManager.getAccountBalance('rMockAddress');

      expect(balance).toBe('10000000');
    });
  });

  describe('generateTestWallets', () => {
    it('should generate sender and receiver wallets', () => {
      const { sender, receiver } = escrowManager.generateTestWallets();

      expect(sender).toBeInstanceOf(Wallet);
      expect(receiver).toBeInstanceOf(Wallet);
      expect(sender.address).not.toBe(receiver.address);
    });
  });
});