import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { getClient } from "../client.js";
import { keypairPath } from "../wallet.js";

export async function initCommand() {
  const { connection, keypair } = await getClient();
  const balance = await connection.getBalance(keypair.publicKey);

  console.log("Verdict CLI wallet");
  console.log("  address:", keypair.publicKey.toBase58());
  console.log("  keypair file:", keypairPath());
  console.log("  balance:", balance / LAMPORTS_PER_SOL, "SOL (devnet)");

  if (balance === 0) {
    console.log();
    console.log("No SOL yet. Fund this wallet with:");
    console.log("  verdict airdrop");
  }
}
