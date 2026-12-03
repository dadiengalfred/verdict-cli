import { Connection } from "@solana/web3.js";
import { loadSdk } from "./sdk.js";
import { asSdkWallet, loadOrCreateKeypair } from "./wallet.js";

export const RPC_URL = process.env.VERDICT_RPC ?? "https://api.devnet.solana.com";

export function getConnection(): Connection {
  return new Connection(RPC_URL, "confirmed");
}

export async function getClient() {
  const { Verdict } = await loadSdk();
  const connection = getConnection();
  const keypair = loadOrCreateKeypair();
  const wallet = asSdkWallet(keypair);
  return { verdict: new Verdict(connection, wallet), connection, keypair, wallet };
}

export function explorerAddress(address: string): string {
  return `https://explorer.solana.com/address/${address}?cluster=devnet`;
}

export function explorerTx(signature: string): string {
  return `https://explorer.solana.com/tx/${signature}?cluster=devnet`;
}
