import { Client, Wallet, EscrowCreate, EscrowFinish, xrpToDrops } from 'xrpl';
import { EscrowData, Paycode, QuantumPayment } from './types';
import { QuantumCrypto } from './crypto';

export class QuantumEscrow {
  private client: Client;

  constructor(serverUrl: string = 'wss://s.altnet.rippletest.net:51233') {
    this.client = new Client(serverUrl);
  }

  async connect(): Promise<void> {
    await this.client.connect();
  }

  async disconnect(): Promise<void> {
    await this.client.disconnect();
  }

  async createQuantumPayment(
    senderWallet: Wallet,
    destinationAddress: string,
    amount: number,
    paycode: Paycode
  ): Promise<QuantumPayment> {
    if (!this.client.isConnected()) {
      throw new Error('Client not connected. Call connect() first.');
    }

    const escrowCreate: EscrowCreate = {
      TransactionType: 'EscrowCreate',
      Account: senderWallet.address,
      Destination: destinationAddress,
      Amount: xrpToDrops(amount.toString()),
      Condition: paycode.condition,
      CancelAfter: Math.floor(Date.now() / 1000) + 3600 // Expires in 1 hour
    };

    const prepared = await this.client.autofill(escrowCreate);
    const signed = senderWallet.sign(prepared);
    const result = await this.client.submitAndWait(signed.tx_blob);

    if (result.result.meta && typeof result.result.meta === 'object' && 'TransactionResult' in result.result.meta) {
      if (result.result.meta.TransactionResult !== 'tesSUCCESS') {
        throw new Error(`Transaction failed: ${result.result.meta.TransactionResult}`);
      }
    }

    const escrowData: EscrowData = {
      escrowId: `${senderWallet.address}:${prepared.Sequence}`,
      owner: senderWallet.address,
      destination: destinationAddress,
      amount: amount.toString(),
      condition: paycode.condition,
      createdAt: new Date(),
      status: 'created'
    };

    return {
      paycode,
      escrow: escrowData,
      transactionHash: result.result.hash
    };
  }

  async finishQuantumPayment(
    receiverWallet: Wallet,
    escrowSequence: number,
    escrowOwner: string,
    paycode: Paycode
  ): Promise<string> {
    if (!this.client.isConnected()) {
      throw new Error('Client not connected. Call connect() first.');
    }

    if (paycode.used) {
      throw new Error('Paycode has already been used');
    }

    const fulfillment = QuantumCrypto.createFulfillment(paycode.preimage);

    const escrowFinish: EscrowFinish = {
      TransactionType: 'EscrowFinish',
      Account: receiverWallet.address,
      Owner: escrowOwner,
      OfferSequence: escrowSequence,
      Condition: paycode.condition,
      Fulfillment: fulfillment
    };

    const prepared = await this.client.autofill(escrowFinish);
    const signed = receiverWallet.sign(prepared);
    const result = await this.client.submitAndWait(signed.tx_blob);

    if (result.result.meta && typeof result.result.meta === 'object' && 'TransactionResult' in result.result.meta) {
      if (result.result.meta.TransactionResult !== 'tesSUCCESS') {
        throw new Error(`Transaction failed: ${result.result.meta.TransactionResult}`);
      }
    }

    QuantumCrypto.markAsUsed(paycode.preimage);
    paycode.used = true;

    return result.result.hash;
  }

  async getEscrowInfo(escrowOwner: string, escrowSequence: number): Promise<any> {
    if (!this.client.isConnected()) {
      throw new Error('Client not connected. Call connect() first.');
    }

    try {
      const response = await this.client.request({
        command: 'ledger_entry',
        escrow: {
          owner: escrowOwner,
          seq: escrowSequence
        }
      });

      return response.result.node;
    } catch (error) {
      return null;
    }
  }

  async getAccountBalance(address: string): Promise<string> {
    if (!this.client.isConnected()) {
      throw new Error('Client not connected. Call connect() first.');
    }

    const response = await this.client.request({
      command: 'account_info',
      account: address
    });

    return response.result.account_data.Balance;
  }

  generateTestWallets(): { sender: Wallet; receiver: Wallet } {
    const sender = Wallet.generate();
    const receiver = Wallet.generate();
    return { sender, receiver };
  }

  async fundWallet(address: string): Promise<boolean> {
    console.log(`💰 Funding wallet ${address}...`);

    try {
      // Try the XRPL.org faucet first
      const response = await fetch(`https://faucet.altnet.rippletest.net/accounts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          destination: address
        }),
      });

      if (response.ok) {
        console.log(`✅ Successfully funded wallet ${address}`);
        // Wait for the funding to propagate on the ledger
        await new Promise(resolve => setTimeout(resolve, 5000));
        return true;
      } else {
        console.log(`⚠️  Faucet returned ${response.status}, trying alternative method...`);

        // Try alternative faucet
        const altResponse = await fetch('https://xrpl.org/xrp-testnet-faucet.html', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: `address=${encodeURIComponent(address)}`
        });

        if (altResponse.ok) {
          console.log(`✅ Successfully funded wallet ${address} via alternative faucet`);
          await new Promise(resolve => setTimeout(resolve, 5000));
          return true;
        }

        console.log(`❌ All funding methods failed. Please manually fund the wallet:`);
        console.log(`   Go to: https://xrpl.org/xrp-testnet-faucet.html`);
        console.log(`   Address: ${address}`);
        return false;
      }
    } catch (error) {
      console.log(`❌ Error during wallet funding: ${error}`);
      console.log(`   Please manually fund the wallet at: https://xrpl.org/xrp-testnet-faucet.html`);
      console.log(`   Address: ${address}`);
      return false;
    }
  }
}