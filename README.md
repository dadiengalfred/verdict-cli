# verdict-cli

A command-line market board built on [`@verdict-protocol/sdk`](https://www.npmjs.com/package/@verdict-protocol/sdk) —
create, list, and inspect [Verdict](https://github.com/XaidenLabs/verdict) prediction markets from your terminal.

This is a standalone project: it installs the SDK fresh from npm and shares
no code with the Verdict monorepo, proving the published package works for
an outside integrator, not just the first-party app.

> Devnet only. The on-chain program is unaudited - don't point real funds at it.

## Install

```bash
npm install
npm run build
```

## Usage

```bash
node dist/cli.js init                         # show this CLI's wallet address and balance
node dist/cli.js airdrop [amount]              # request devnet SOL (default 1)
node dist/cli.js create "<question>" [flags]   # create a real market on devnet
  --threshold <n>     price market: $ threshold (default 200)
  --days <n>          days until expiry (default 1)
  --optimistic         create an optimistic market instead of a price one
  --source "<text>"    optimistic: resolution source
  --edge "<text>"      optimistic: edge cases
node dist/cli.js list                          # list every market on devnet
node dist/cli.js show <marketId>               # show one market's status and rules
node dist/cli.js price <marketId>              # post a live Pyth price and submit it
                                                 # as evidence (needs VERDICT_PYTH_API_KEY)
```

The wallet is a local keypair persisted to `~/.verdict-cli/keypair.json` on
first run - the same identity is reused across commands.

Solana's devnet RPC faucet (`requestAirdrop`) has been closed network-wide;
if `airdrop` fails, fund the printed address yourself at
[faucet.solana.com](https://faucet.solana.com).

### Note on dependencies (`scripts/patch-pyth-jito.cjs`)

`@pythnetwork/solana-utils@0.8.0`'s CJS build eagerly `require()`s `jito-ts`
just to expose an optional Jito-bundle helper this CLI never calls - and
jito-ts's own nested `rpc-websockets` has an incomplete `exports` map that
crashes under current Node's stricter CJS resolver. A small `postinstall`
script makes that one require lazy instead (matching how later upstream
code already does it), so `npm install` works out of the box.
