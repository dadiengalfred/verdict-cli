import { Keypair, Transaction, VersionedTransaction } from "@solana/web3.js";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const CONFIG_DIR = join(homedir(), ".verdict-cli");
const KEYPAIR_PATH = join(CONFIG_DIR, "keypair.json");

/** Loads the CLI's local wallet, creating one on first run. This is what
 * makes `verdict` a real tool with a persistent identity across commands,
 * instead of a throwaway keypair per invocation. */
export function loadOrCreateKeypair(): Keypair {
  if (existsSync(KEYPAIR_PATH)) {
    const secret = JSON.parse(readFileSync(KEYPAIR_PATH, "utf8")) as number[];
    return Keypair.fromSecretKey(Uint8Array.from(secret));
  }

  const keypair = Keypair.generate();
  mkdirSync(CONFIG_DIR, { recursive: true });
  writeFileSync(KEYPAIR_PATH, JSON.stringify(Array.from(keypair.secretKey)));
  return keypair;
}

export function keypairPath(): string {
  return KEYPAIR_PATH;
}

/** The minimal signer shape @verdict-protocol/sdk needs - no wallet-adapter
 * dependency required, just { publicKey, signTransaction }. */
export function asSdkWallet(keypair: Keypair) {
  return {
    publicKey: keypair.publicKey,
    signTransaction: async <T extends Transaction | VersionedTransaction>(tx: T): Promise<T> => {
      if (tx instanceof VersionedTransaction) {
        tx.sign([keypair]);
      } else {
        tx.partialSign(keypair);
      }
      return tx;
    },
  };
}
