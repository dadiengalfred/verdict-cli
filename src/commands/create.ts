import type { MarketRules } from "@verdict-protocol/sdk";
import { getClient, explorerAddress } from "../client.js";
import { loadSdk } from "../sdk.js";

const RESOLVER_RENT_LAMPORTS = 60_000_000n;
const THRESHOLD_EXPO = -2;

interface CreateOptions {
  question: string;
  optimistic: boolean;
  threshold: number;
  days: number;
  source: string;
  edge: string;
}

function parseArgs(args: string[]): CreateOptions {
  const question = args[0];
  if (!question) {
    throw new Error('Usage: verdict create "<question>" [--threshold 200] [--days 1] [--optimistic] [--source "..."] [--edge "..."]');
  }

  const flags: Record<string, string> = {};
  for (let i = 1; i < args.length; i++) {
    if (args[i].startsWith("--")) {
      const key = args[i].slice(2);
      if (key === "optimistic") {
        flags[key] = "true";
      } else {
        flags[key] = args[++i];
      }
    }
  }

  return {
    question,
    optimistic: flags.optimistic === "true",
    threshold: flags.threshold ? Number(flags.threshold) : 200,
    days: flags.days ? Number(flags.days) : 1,
    source: flags.source ?? "Official result published by the event organizer.",
    edge: flags.edge ?? "If postponed past the window, the market voids and resolves NO.",
  };
}

export async function createCommand(args: string[]) {
  const opts = parseArgs(args);
  const { verdict, keypair } = await getClient();
  const { MOCK_USDC_MINT_DEVNET, SOL_USD_FEED_ID, rulesHash } = await loadSdk();

  const endTs = Math.floor(Date.now() / 1000) + Math.round(opts.days * 86_400);

  const rules: MarketRules = opts.optimistic
    ? {
        version: 1,
        kind: "optimistic",
        question: opts.question,
        resolution_source: opts.source,
        edge_cases: opts.edge,
        end_ts: endTs,
        fallback: "No valid evidence by end_ts -> stays open until proposed.",
      }
    : {
        version: 1,
        kind: "price",
        question: opts.question,
        feed_id: "SOL/USD",
        comparator: "gt",
        threshold: opts.threshold.toFixed(2),
        observation: "first Pyth update with publish_time >= end_ts",
        end_ts: endTs,
        max_delay_secs: 300,
        max_conf_bps: 50,
        fallback: "No valid evidence by end_ts + max_delay_secs -> escalates to the optimistic path.",
      };

  const hash = rulesHash(rules);
  console.log("Question:", opts.question);
  console.log("Rules hash:", hash.toString("hex"));
  console.log(`Creating a real ${opts.optimistic ? "optimistic" : "price"} market on devnet...`);

  const result = opts.optimistic
    ? await verdict.createOptimisticMarket({
        creator: keypair.publicKey,
        collateralMint: MOCK_USDC_MINT_DEVNET,
        endTs: BigInt(endTs),
        name: opts.question.slice(0, 64),
        rulesHash: hash,
        resolverRentLamports: RESOLVER_RENT_LAMPORTS,
      })
    : await verdict.createPriceMarket({
        creator: keypair.publicKey,
        collateralMint: MOCK_USDC_MINT_DEVNET,
        endTs: BigInt(endTs),
        name: opts.question.slice(0, 64),
        feedId: SOL_USD_FEED_ID,
        comparator: "gt",
        threshold: BigInt(Math.round(opts.threshold * 100)),
        thresholdExpo: THRESHOLD_EXPO,
        maxConfBps: 50,
        maxDelaySecs: 300n,
        rulesHash: hash,
        resolverRentLamports: RESOLVER_RENT_LAMPORTS,
      });

  console.log();
  console.log(`Created market #${result.marketId.toString()}`);
  console.log("pm-AMM market:", explorerAddress(result.pmMarket.toBase58()));
  console.log();
  console.log("Check on it anytime with:");
  console.log(`  verdict show ${result.marketId.toString()}`);
}
