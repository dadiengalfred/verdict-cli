// @pythnetwork/solana-utils@0.8.0's CJS build (node_modules/@pythnetwork/
// solana-utils/dist/cjs/jito.cjs) does an eager, top-level
// `require("jito-ts/dist/sdk/block-engine/types")`. jito-ts's own nested
// rpc-websockets build has an incomplete "exports" map for the subpath
// Node's CJS loader asks for under Node 26's stricter resolver, so simply
// requiring @pythnetwork/pyth-solana-receiver (which pulls this in just to
// expose an optional Jito-bundle helper we never call) crashes before our
// code runs at all.
//
// This CLI never calls sendTransactionsJito/Jito bundling, so the fix is to
// make that one require lazy (inside the function, like later upstream
// releases do) instead of patching jito-ts/rpc-websockets themselves. Runs
// automatically via the "postinstall" script; safe to run more than once.
const fs = require("node:fs");
const path = require("node:path");

const file = path.join(
  __dirname,
  "..",
  "node_modules",
  "@pythnetwork",
  "solana-utils",
  "dist",
  "cjs",
  "jito.cjs",
);

if (!fs.existsSync(file)) {
  console.log("[patch-pyth-jito] jito.cjs not found - nothing to patch (dependency tree may have changed).");
  process.exit(0);
}

let src = fs.readFileSync(file, "utf8");

if (src.includes("logger = _tslog.dummyLogger)")) {
  const eagerRequires = 'const _types = require("jito-ts/dist/sdk/block-engine/types");\nconst _tslog = require("ts-log");\n';
  if (!src.includes(eagerRequires)) {
    console.log("[patch-pyth-jito] Expected pattern not found - skipping (may already differ upstream).");
    process.exit(0);
  }

  src = src.replace(eagerRequires, "");
  src = src.replace(
    "async function sendTransactionsJito(transactions, searcherClients, wallet, options = {}, logger = _tslog.dummyLogger) {",
    'async function sendTransactionsJito(transactions, searcherClients, wallet, options = {}, logger) {\n    const _types = require("jito-ts/dist/sdk/block-engine/types");\n    const _tslog = require("ts-log");\n    if (!logger) logger = _tslog.dummyLogger;',
  );
  fs.writeFileSync(file, src);
  console.log("[patch-pyth-jito] Patched jito.cjs: moved the jito-ts require lazy, inside sendTransactionsJito.");
} else {
  console.log("[patch-pyth-jito] Already patched (or already lazy upstream) - nothing to do.");
}
