// @verdict-protocol/sdk is ESM-only. This project runs as CommonJS because
// @solana/web3.js's transitive deps (rpc-websockets, jito-ts) don't resolve
// cleanly when pulled in through an ESM entry point under current Node.
//
// A real dynamic import() is the one way to still reach the ESM-only SDK
// from here - but TypeScript's CommonJS output rewrites a literal
// `import()` into `require()`, which can't load an ESM-only package.
// Building it via `new Function` keeps it a genuine native import() that
// TypeScript can't see to downlevel.
const dynamicImport: (specifier: string) => Promise<typeof import("@verdict-protocol/sdk")> = new Function(
  "specifier",
  "return import(specifier)",
) as never;

let sdkPromise: Promise<typeof import("@verdict-protocol/sdk")> | null = null;

export function loadSdk() {
  if (!sdkPromise) sdkPromise = dynamicImport("@verdict-protocol/sdk");
  return sdkPromise;
}
