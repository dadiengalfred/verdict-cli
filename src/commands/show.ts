import { getClient, explorerAddress } from "../client.js";

export async function showCommand(marketIdStr: string) {
  const { verdict } = await getClient();
  const marketId = BigInt(marketIdStr);
  const market = await verdict.getMarket(marketId);

  if (!market) {
    console.log(`Market #${marketIdStr} doesn't exist on devnet.`);
    return;
  }

  console.log(`Market #${marketId.toString()}`);
  console.log("  kind:", market.kind + (market.escalated ? " (escalated)" : ""));
  console.log("  status:", market.status);
  console.log("  end:", new Date(Number(market.endTs) * 1000).toLocaleString());
  console.log("  rules hash:", market.rulesHash.toString("hex"));
  console.log("  pm-AMM market:", explorerAddress(market.pmMarket.toBase58()));

  if (market.kind === "price") {
    console.log("  rule:", market.comparator, market.threshold.toString(), `(x10^${market.thresholdExpo})`);
  }

  if (market.status === "finalized" || market.status === "settled") {
    console.log("  final outcome:", market.finalOutcome.toUpperCase());
  }
}
