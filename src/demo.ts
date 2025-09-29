import { Wallet } from 'xrpl';
import { QuantumCrypto } from './crypto';
import { QuantumEscrow } from './escrow';

async function demonstrateQuantumProtection() {
  console.log('🔒 XRPL Quantum Protection Demo');
  console.log('=================================\n');

  const escrowManager = new QuantumEscrow();

  try {
    console.log('📡 Connecting to XRPL Testnet...');
    await escrowManager.connect();
    console.log('✅ Connected successfully\n');

    console.log('👛 Generating test wallets...');
    const { sender, receiver } = escrowManager.generateTestWallets();
    console.log(`Sender Address: ${sender.address}`);
    console.log(`Receiver Address: ${receiver.address}\n`);

    console.log('💰 Attempting to fund test wallets automatically...\n');
    const fundingSender = await escrowManager.fundWallet(sender.address);

    if (!fundingSender) {
      console.log('\n⚠️  Automatic funding failed. Please fund the sender wallet manually.');
      console.log(`   Go to: https://xrpl.org/xrp-testnet-faucet.html`);
      console.log(`   Enter address: ${sender.address}\n`);

      const shouldContinue = await askUser('Have you funded the sender wallet? Continue with demo? (y/n): ');
      if (!shouldContinue) {
        console.log('Demo stopped. Please fund the wallet and try again.');
        return;
      }
    }

    // Fund receiver wallet (less critical for initial demo)
    await escrowManager.fundWallet(receiver.address);
    console.log('');

    console.log('🔐 Generating quantum-safe paycode...');
    const paycode = QuantumCrypto.generatePaycode();
    console.log(`Paycode ID: ${paycode.id}`);
    console.log(`Preimage: ${paycode.preimage}`);
    console.log(`SHA-256 Hash: ${paycode.hash}`);
    console.log(`Condition: ${paycode.condition}\n`);

    console.log('💡 Security Analysis:');
    console.log(`   ${QuantumCrypto.getSecurityLevel()}`);
    console.log('   Even with quantum computers, breaking this requires ~2^128 operations\n');

    console.log('📊 Checking sender balance...');
    try {
      const balance = await escrowManager.getAccountBalance(sender.address);
      console.log(`Sender balance: ${parseInt(balance) / 1000000} XRP\n`);

      if (parseInt(balance) < 10000000) { // Less than 10 XRP
        console.log('❌ Insufficient balance for demo. Please fund the wallet first.');
        return;
      }
    } catch (error) {
      console.log('❌ Sender wallet not found or has no balance. Please fund it first.');
      console.log('   Use: https://xrpl.org/xrp-testnet-faucet.html\n');
      return;
    }

    console.log('🔒 Creating quantum-protected escrow (1 XRP)...');
    const quantumPayment = await escrowManager.createQuantumPayment(
      sender,
      receiver.address,
      1, // 1 XRP
      paycode
    );

    console.log('✅ Escrow created successfully!');
    console.log(`Transaction Hash: ${quantumPayment.transactionHash}`);
    console.log(`Escrow ID: ${quantumPayment.escrow.escrowId}\n`);

    console.log('🔍 Verifying escrow on ledger...');
    const escrowInfo = await escrowManager.getEscrowInfo(sender.address, parseInt(quantumPayment.escrow.escrowId.split(':')[1]));
    if (escrowInfo) {
      console.log('✅ Escrow confirmed on XRPL ledger');
      console.log(`Amount: ${parseInt(escrowInfo.Amount) / 1000000} XRP`);
      console.log(`Condition: ${escrowInfo.Condition}\n`);
    }

    console.log('🔓 Now simulating payment claim...');
    console.log('   The receiver uses the preimage to unlock the funds\n');

    const finishTxHash = await escrowManager.finishQuantumPayment(
      receiver,
      parseInt(quantumPayment.escrow.escrowId.split(':')[1]),
      sender.address,
      paycode
    );

    console.log('🎉 Payment completed successfully!');
    console.log(`Finish Transaction Hash: ${finishTxHash}`);
    console.log('✅ Funds transferred using quantum-resistant proof\n');

    console.log('📊 Checking final balances...');
    const finalSenderBalance = await escrowManager.getAccountBalance(sender.address);
    const finalReceiverBalance = await escrowManager.getAccountBalance(receiver.address);
    console.log(`Sender final balance: ${parseInt(finalSenderBalance) / 1000000} XRP`);
    console.log(`Receiver final balance: ${parseInt(finalReceiverBalance) / 1000000} XRP\n`);

    console.log('🔒 Demo completed! Key achievements:');
    console.log('   ✅ Generated quantum-safe paycode');
    console.log('   ✅ Created escrow with SHA-256 condition');
    console.log('   ✅ Successfully claimed payment with preimage');
    console.log('   ✅ No ECC signature compromise can steal these funds');

  } catch (error) {
    console.error('❌ Demo failed:', error);
  } finally {
    await escrowManager.disconnect();
    console.log('\n📡 Disconnected from XRPL');
  }
}

function askUser(question: string): Promise<boolean> {
  return new Promise((resolve) => {
    const readline = require('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    rl.question(question, (answer: string) => {
      rl.close();
      resolve(answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes');
    });
  });
}

if (require.main === module) {
  demonstrateQuantumProtection().catch(console.error);
}