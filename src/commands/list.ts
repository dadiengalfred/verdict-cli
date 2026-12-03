import { getClient } from "../client.js";

export async function listCommand() {
  const { verdict } = await getClient();
  const markets = await verdict.listMarkets();

  if (markets.length === 0) {
    console.log("No markets on devnet yet. Create one with:");
    console.log('  verdict create "Will SOL be above $200 at expiry?"');
    return;
  }

  const sorted = markets.sort((a, b) => Number(b.marketId - a.marketId));
  console.log(`${sorted.length} market(s) on devnet:\n`);
  for (const m of sorted) {
    console.log(`#${m.marketId.toString().padEnd(12)} ${m.kind.padEnd(11)} ${m.status}`);
  }
}
