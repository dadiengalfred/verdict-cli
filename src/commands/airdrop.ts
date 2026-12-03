import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { getClient } from "../client.js";

export async function airdropCommand(amountSol: number) {
  const { connection, keypair } = await getClient();

  console.log(`Requesting ${amountSol} SOL devnet airdrop for ${keypair.publicKey.toBase58()}...`);

  let lastError: unknown;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const sig = await connection.requestAirdrop(keypair.publicKey, amountSol * LAMPORTS_PER_SOL);
      await connection.confirmTransaction(sig, "confirmed");
      const balance = await connection.getBalance(keypair.publicKey);
      console.log(`Funded. New balance: ${balance / LAMPORTS_PER_SOL} SOL`);
      return;
    } catch (e) {
      lastError = e;
      console.log(`  attempt ${attempt}/5 failed: ${e instanceof Error ? e.message : e}`);
      if (attempt < 5) await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
  throw lastError;
}
