import { HermesClient } from "@pythnetwork/hermes-client";
import { PythSolanaReceiver } from "@pythnetwork/pyth-solana-receiver";
import { getClient, explorerTx } from "../client.js";
import { loadSdk } from "../sdk.js";

/** Posts a real, live Pyth price update on-chain and submits it as evidence
 * for a price market - the same flow Verdict's own devnet demo markets were
 * settled with, just driven from the CLI instead of a one-off script. */
export async function priceCommand(marketIdStr: string) {
  const apiKey = process.env.VERDICT_PYTH_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Set VERDICT_PYTH_API_KEY to a Pyth Hermes API key first:\n" +
        "  export VERDICT_PYTH_API_KEY=... && verdict price <marketId>",
    );
  }

  const marketId = BigInt(marketIdStr);
  const { verdict, connection, keypair } = await getClient();
  const { SOL_USD_FEED_ID, BTC_USD_FEED_ID } = await loadSdk();

  const market = await verdict.getMarket(marketId);
  if (!market) throw new Error(`Market #${marketIdStr} doesn't exist on devnet.`);
  if (market.kind !== "price") throw new Error(`Market #${marketIdStr} isn't a price market.`);
  if (market.status !== "created") {
    throw new Error(`Market #${marketIdStr} is already "${market.status}" - evidence was already submitted.`);
  }

  const feedId = market.feedId.equals(BTC_USD_FEED_ID) ? BTC_USD_FEED_ID : SOL_USD_FEED_ID;
  const feedName = feedId === BTC_USD_FEED_ID ? "BTC/USD" : "SOL/USD";
  const feedIdHex = feedId.toString("hex");

  console.log(`Fetching live ${feedName} price from Pyth Hermes...`);
  const hermes = new HermesClient("https://hermes.pyth.network", { accessToken: apiKey });
  const priceUpdates = await hermes.getLatestPriceUpdates([feedIdHex], { encoding: "base64" });
  const parsed = priceUpdates.parsed?.[0]?.price;
  if (!parsed) throw new Error("Hermes returned no price for this feed.");

  const human = Number(parsed.price) * 10 ** parsed.expo;
  console.log(`  ${feedName} = $${human.toFixed(2)} (publish_time ${new Date(parsed.publish_time * 1000).toISOString()})`);

  const wallet = {
    publicKey: keypair.publicKey,
    payer: keypair,
    signTransaction: async (tx: any) => {
      tx.partialSign(keypair);
      return tx;
    },
    signAllTransactions: async (txs: any[]) => {
      for (const tx of txs) tx.partialSign(keypair);
      return txs;
    },
  };

  console.log("Posting the price update on-chain...");
  const receiver = new PythSolanaReceiver({ connection, wallet: wallet as any });
  const txBuilder = receiver.newTransactionBuilder({ closeUpdateAccounts: false });
  await txBuilder.addPostPriceUpdates(priceUpdates.binary.data);
  const priceUpdateAccount = txBuilder.getPriceUpdateAccount(`0x${feedIdHex}`);
  console.log("  price update account:", priceUpdateAccount.toBase58());

  const postTxs = await txBuilder.buildVersionedTransactions({ computeUnitPriceMicroLamports: 50_000 });
  for (const { tx, signers } of postTxs) {
    tx.sign([keypair, ...signers]);
    const sig = await connection.sendTransaction(tx, { skipPreflight: true });
    await connection.confirmTransaction(sig, "confirmed");
    console.log("  post tx:", explorerTx(sig));
  }

  console.log("Submitting price evidence to Verdict...");
  const submitSig = await verdict.submitPriceEvidence(keypair.publicKey, marketId, priceUpdateAccount);
  console.log("  submit_price_evidence tx:", explorerTx(submitSig));

  const updated = await verdict.getMarket(marketId);
  console.log();
  console.log(`Market #${marketIdStr} status is now: ${updated?.status}`);
}
