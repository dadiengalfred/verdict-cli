#!/usr/bin/env -S node --experimental-strip-types
import { initCommand } from "./commands/init.js";
import { airdropCommand } from "./commands/airdrop.js";
import { listCommand } from "./commands/list.js";
import { showCommand } from "./commands/show.js";
import { createCommand } from "./commands/create.js";
import { priceCommand } from "./commands/price.js";

const USAGE = `verdict - a command-line market board built on @verdict-protocol/sdk

Usage:
  verdict init                         Show this CLI's wallet address and balance
  verdict airdrop [amount]             Request devnet SOL (default 1)
  verdict create "<question>" [flags]  Create a real market on devnet
    --threshold <n>     Price market: $ threshold (default 200)
    --days <n>          Days until expiry (default 1)
    --optimistic        Create an optimistic market instead of a price one
    --source "<text>"   Optimistic: resolution source
    --edge "<text>"     Optimistic: edge cases
  verdict list                         List every market on devnet
  verdict show <marketId>              Show one market's status and rules
  verdict price <marketId>             Post a live Pyth price and submit it
                                        as evidence (needs VERDICT_PYTH_API_KEY)
`;

async function main() {
  const [, , cmd, ...args] = process.argv;

  switch (cmd) {
    case "init":
      return initCommand();
    case "airdrop":
      return airdropCommand(args[0] ? Number(args[0]) : 1);
    case "create":
      return createCommand(args);
    case "list":
      return listCommand();
    case "show":
      if (!args[0]) throw new Error("Usage: verdict show <marketId>");
      return showCommand(args[0]);
    case "price":
      if (!args[0]) throw new Error("Usage: verdict price <marketId>");
      return priceCommand(args[0]);
    default:
      console.log(USAGE);
      if (cmd) process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error("Error:", e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
