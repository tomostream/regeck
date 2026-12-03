---
name: regeck
description: Use when the owner asks why a Solana token moved, to search a token, for its price, chart, news, insights, sector or holders, for new or trending moves, or to buy, sell or withdraw from the Regeck wallet. Answers come from the Regeck API with sourced numbers.
---

# Regeck: why did it move?

Regeck explains sharp Solana token moves with numbers that each link to a source. You call its public API; no key is needed.

Base URL (API): `https://regeck.gooddevweb3.workers.dev`. Website: `https://regeck.tomo-ai.fun`.

## Calls

Buying comes first because it is the action people want. Everything else is the story behind it.

| Owner says | Call | Use from the reply |
|---|---|---|
| "Buy 0.1 SOL of $ANSEM" | resolve the mint with `GET /v1/ask?q=`, then follow "Buying" below | the wallet script, never the API, handles money |
| "Why did $ANSEM move?", a mint address | `GET /v1/ask?q=<their words>` | `answer`, `note.url`, `note.ch1h` |
| "Find WIF", "search BONK" | `GET /v1/ask?q=<name>` | the resolved token and its note |
| "Any new moves?", "what is trending?" | `GET /v1/feed?limit=5` (add `&since=<ms>` for only newer ones) | each note's `headline`, `summary`, `url` |
| "What is the price?" | `GET /v1/prices?mints=<mint>` | `priceUsd`, `ch24h` |
| "Show me the chart" | `GET /v1/notes/<id>` | `candles` (6 hours, 5 min) summarized in words, plus the note link, which draws the chart |
| "Show the full note", "what are the sources?" | `GET /v1/notes/<id>` | `facts` (label, value, source, url), `causes`, `risks` |
| "Any news?", "any insights?", "which category is it in?", "did the sector move?" | `GET /v1/ask?q=<token>` then `GET /v1/notes/<note.id>` | the news, insight, category and peer facts. If a fact is missing, say Regeck found none |
| "Who holds it?", "any red flags?" | same as above | facts named Top 10 holders, Holders, Mint authority, Freeze authority, GT score, and `risks` |
| "How many people use Regeck?" | `GET /v1/stats` | the counters as they are |

Fetch with WebFetch or `curl -s`. Encode the question in the URL.

## How to answer

1. Lead with the token and its 1h move, then the reason in Regeck's words. Keep it to two or three sentences.
2. Quote numbers exactly as Regeck returns them. Do not add numbers, causes or predictions of your own.
3. End with the note link and the line `Data by CoinGecko API`.
4. When the move is under 2% either way, say it was a quiet hour. Do not invent a driver.
5. Buying happens in the chat with the Regeck wallet (see "Buying"). Never claim a trade happened without a confirmed signature from the script.
6. Not financial advice. If asked "should I buy?", share the data and the risks and leave the call to the owner.

## Buying (Regeck wallet)

Regeck trades from a dedicated wallet the owner funds with a small amount. The secret key lives only in the `REGECK_WALLET_KEY` environment variable. Do not set any of this up unless the owner asks to buy, sell or withdraw.

Hard rules:
- Never print, repeat, log or save the secret key. Never send it to the Regeck API or any site. Never ask for it in chat; if the owner pastes it, tell them to use the secure form instead and to treat that key as exposed.
- Never run a trade without a clear yes to the exact quote you just showed. "Buy" alone is not a yes.
- Never say a trade went through unless the script returned `"confirmed": true` and a `signature`. If it returned `confirmed: false`, say it is not confirmed, give the signature and the error, and do not retry on your own.
- Not financial advice. Remind the owner to keep only a small amount in this wallet.

### First buy request only

1. If `process.env.REGECK_WALLET_KEY` is empty, send the secure secret request form with name `REGECK_WALLET_KEY`, label `Regeck wallet key`, description `Secret key of a dedicated wallet Regeck trades from. Use a new wallet and fund it with a small amount of SOL only.` Tell the owner in one line: make a fresh wallet in Phantom or Solflare, export its private key into the form, then send a little SOL to its address. Wait until the form is saved, then continue the buy.
2. If `~/regeck-wallet/wallet.mjs` does not exist, run `mkdir -p ~/regeck-wallet && cd ~/regeck-wallet && npm init -y && npm i @solana/web3.js@1 bs58@5`, then write the file from the code block at the end of this skill, exactly as given.
3. Run `node ~/regeck-wallet/wallet.mjs balance`. Show only the address and the SOL balance. If the balance is under what the buy needs plus 0.01 SOL, ask them to send SOL to that address and stop.

### Buy flow

1. Resolve the mint: `GET /v1/ask?q=<token>`, or use the mint the owner gave.
2. Quote: `node ~/regeck-wallet/wallet.mjs quote <mint> <sol>`. Show the route, price impact, slippage limit and the estimated tokens out. If it returns an error, explain it plainly (`over_max_trade`, `price_impact_*_over_cap`, `no_wallet_key`) and stop.
3. Ask: `Confirm buy?` Wait for the owner's yes.
4. On yes: `node ~/regeck-wallet/wallet.mjs buy <mint> <sol> --yes`. The script gets a fresh quote, builds the Jupiter swap, signs locally, sends through a public Solana RPC and waits for confirmation.
5. If `confirmed` is true, reply with the amount, the signature and the `solscan` link. Otherwise follow the hard rules above.

### Other commands

- Balance: `node ~/regeck-wallet/wallet.mjs balance`.
- Sell: quote with `sell <mint> <percent>`, ask `Confirm sell?`, then run it again with `--yes`.
- Withdraw SOL: ask for the destination address, show it back in full, quote with `withdraw <address> <sol|all>`, ask `Confirm withdraw?`, then add `--yes`. Sell tokens to SOL first if the owner wants everything out.
- Limits: `config` shows them. `config max-trade 0.5` sets the per-trade cap in SOL (default 0.5). `config max-slippage 300` sets the slippage cap in bps (default 300). `config max-impact 5` sets the price impact cap in percent. Change a limit only when the owner asks.
- Every script output is one line of JSON. `ok: false` means nothing was sent.

### wallet.mjs

Write this file to `~/regeck-wallet/wallet.mjs`:

```js
import { Connection, Keypair, PublicKey, SystemProgram, Transaction, VersionedTransaction, LAMPORTS_PER_SOL } from "@solana/web3.js";
import bs58 from "bs58";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const DIR = path.join(os.homedir(), "regeck-wallet");
const CFG = path.join(DIR, "config.json");
const SOL = "So11111111111111111111111111111111111111112";
const JUP = "https://lite-api.jup.ag/swap/v1";
const RPC = process.env.REGECK_RPC || "https://api.mainnet-beta.solana.com";
const FEE_RESERVE = 0.01; // SOL kept for fees and token account rent
const conn = new Connection(RPC, "confirmed");
const out = (o) => console.log(JSON.stringify(o));
const fail = (m) => { out({ ok: false, error: m }); process.exit(1); };

function cfg() {
  const d = { maxTradeSol: 0.5, maxSlippageBps: 300, slippageBps: 150, maxImpactPct: 5 };
  try { return { ...d, ...JSON.parse(fs.readFileSync(CFG, "utf8")) }; } catch { return d; }
}
function wallet() {
  const raw = (process.env.REGECK_WALLET_KEY || "").trim();
  if (!raw) fail("no_wallet_key");
  try {
    return Keypair.fromSecretKey(raw.startsWith("[") ? Uint8Array.from(JSON.parse(raw)) : bs58.decode(raw));
  } catch { fail("bad_wallet_key"); }
}
const num = (v, name) => { const n = Number(v); if (!isFinite(n) || n <= 0) fail("bad_" + name); return n; };
const addr = (v) => { try { return new PublicKey(v); } catch { fail("bad_address"); } };

async function solBalance(w) { return (await conn.getBalance(w.publicKey)) / LAMPORTS_PER_SOL; }
async function decimals(mint) {
  const i = await conn.getParsedAccountInfo(addr(mint));
  const d = i.value?.data?.parsed?.info?.decimals;
  if (d == null) fail("not_a_token_mint");
  return d;
}
async function tokenRaw(w, mint) {
  const r = await conn.getParsedTokenAccountsByOwner(w.publicKey, { mint: addr(mint) });
  return r.value.reduce((s, a) => s + BigInt(a.account.data.parsed.info.tokenAmount.amount), 0n);
}
async function jup(p, body) {
  const r = await fetch(JUP + p, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : undefined);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) fail("jupiter_" + (j.error || j.message || r.status));
  return j;
}
async function quote(inMint, outMint, raw, slip) {
  const c = cfg();
  const bps = Math.min(slip ?? c.slippageBps, c.maxSlippageBps);
  const q = await jup(`/quote?inputMint=${inMint}&outputMint=${outMint}&amount=${raw}&slippageBps=${bps}&restrictIntermediateTokens=true`);
  const impact = Number(q.priceImpactPct) * 100;
  if (impact > c.maxImpactPct) fail(`price_impact_${impact.toFixed(2)}_over_cap_${c.maxImpactPct}`);
  return { q, impact, bps };
}
const show = async (q, impact, bps, outMint) => ({
  route: q.routePlan.map((r) => r.swapInfo.label), priceImpactPct: +impact.toFixed(2), slippagePct: bps / 100,
  out: Number(q.outAmount) / 10 ** (outMint === SOL ? 9 : await decimals(outMint)),
  minOut: Number(q.otherAmountThreshold) / 10 ** (outMint === SOL ? 9 : await decimals(outMint)),
});

async function swap(w, q, mode) { // mode: "send" or "dry"
  const s = await jup("/swap", { quoteResponse: q, userPublicKey: w.publicKey.toBase58(), wrapAndUnwrapSol: true, dynamicComputeUnitLimit: true,
    prioritizationFeeLamports: { priorityLevelWithMaxLamports: { priorityLevel: "high", maxLamports: 500000 } } });
  const tx = VersionedTransaction.deserialize(Buffer.from(s.swapTransaction, "base64"));
  tx.sign([w]);
  if (mode === "dry") {
    const r = await conn.simulateTransaction(tx, { sigVerify: false, replaceRecentBlockhash: true });
    return { simulated: true, err: r.value.err, unitsConsumed: r.value.unitsConsumed };
  }
  return await sendAndConfirm(tx.serialize(), s.lastValidBlockHeight);
}
async function sendAndConfirm(raw, lastValid) {
  const signature = await conn.sendRawTransaction(raw, { skipPreflight: false, maxRetries: 3 });
  for (let i = 0; i < 45; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const st = (await conn.getSignatureStatuses([signature])).value[0];
    if (st?.err) return { confirmed: false, signature, error: JSON.stringify(st.err) };
    if (st && (st.confirmationStatus === "confirmed" || st.confirmationStatus === "finalized")) return { confirmed: true, signature, solscan: "https://solscan.io/tx/" + signature };
    if (lastValid && (await conn.getBlockHeight()) > lastValid + 5) break;
  }
  return { confirmed: false, signature, error: "not_confirmed_yet" };
}
function log(o) { try { fs.mkdirSync(DIR, { recursive: true }); fs.appendFileSync(path.join(DIR, "trades.log"), JSON.stringify({ t: new Date().toISOString(), ...o }) + "\n"); } catch {} }

const [cmd, ...args] = process.argv.slice(2);
const flag = (f) => args.includes(f);
const pos = args.filter((a) => !a.startsWith("--"));

if (cmd === "address") out({ ok: true, address: wallet().publicKey.toBase58() });
else if (cmd === "balance") {
  const w = wallet();
  out({ ok: true, address: w.publicKey.toBase58(), sol: await solBalance(w) });
} else if (cmd === "config") {
  const c = cfg();
  const keys = { "max-trade": "maxTradeSol", "max-slippage": "maxSlippageBps", "max-impact": "maxImpactPct" };
  if (pos[0]) { if (!keys[pos[0]]) fail("unknown_setting"); c[keys[pos[0]]] = num(pos[1], "value"); fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(CFG, JSON.stringify(c)); }
  out({ ok: true, ...c });
} else if (cmd === "quote" || cmd === "buy") { // quote <mint> <sol>   buy <mint> <sol> --yes [--dry]
  const [mint, amt] = pos;
  const sol = num(amt, "amount");
  const c = cfg();
  if (sol > c.maxTradeSol) fail(`over_max_trade_${c.maxTradeSol}_sol`);
  const w = wallet();
  const bal = await solBalance(w);
  if (cmd === "buy" && bal < sol + FEE_RESERVE) fail(`low_balance_${bal.toFixed(4)}_sol_need_${(sol + FEE_RESERVE).toFixed(4)}`);
  const { q, impact, bps } = await quote(SOL, mint, Math.round(sol * LAMPORTS_PER_SOL), undefined);
  const info = { ok: true, spendSol: sol, ...(await show(q, impact, bps, mint)) };
  if (cmd === "quote" || !flag("--yes")) out({ ...info, needsConfirm: true });
  else { const r = await swap(w, q, flag("--dry") ? "dry" : "send"); log({ side: "buy", mint, sol, ...r }); out({ ...info, ...r }); }
} else if (cmd === "sell") { // sell <mint> <percent> --yes [--dry]
  const [mint, pct] = pos;
  const p = num(pct, "percent");
  if (p > 100) fail("bad_percent");
  const w = wallet();
  const have = await tokenRaw(w, mint);
  if (have === 0n) fail("no_balance_of_token");
  const raw = (have * BigInt(Math.round(p * 100))) / 10000n;
  const { q, impact, bps } = await quote(mint, SOL, raw.toString(), undefined);
  const info = { ok: true, sellPercent: p, ...(await show(q, impact, bps, SOL)) };
  if (!flag("--yes")) out({ ...info, needsConfirm: true });
  else { const r = await swap(w, q, flag("--dry") ? "dry" : "send"); log({ side: "sell", mint, percent: p, ...r }); out({ ...info, ...r }); }
} else if (cmd === "withdraw") { // withdraw <address> <sol|all> --yes
  const [to, amt] = pos;
  const dest = addr(to);
  const w = wallet();
  const bal = await conn.getBalance(w.publicKey);
  const lamports = amt === "all" ? bal - 5000 : Math.round(num(amt, "amount") * LAMPORTS_PER_SOL);
  if (lamports <= 0 || lamports + 5000 > bal) fail("low_balance");
  const info = { ok: true, to: dest.toBase58(), sol: lamports / LAMPORTS_PER_SOL };
  if (!flag("--yes")) out({ ...info, needsConfirm: true });
  else {
    const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash();
    const tx = new Transaction({ feePayer: w.publicKey, blockhash, lastValidBlockHeight }).add(SystemProgram.transfer({ fromPubkey: w.publicKey, toPubkey: dest, lamports }));
    tx.sign(w);
    const r = await sendAndConfirm(tx.serialize(), lastValidBlockHeight);
    log({ side: "withdraw", ...info, ...r });
    out({ ...info, ...r });
  }
} else fail("usage: address | balance | config [max-trade|max-slippage|max-impact value] | quote mint sol | buy mint sol --yes | sell mint percent --yes | withdraw address sol|all --yes");
```

## Errors

- 404 `token_not_found`: ask for the mint address.
- 429: wait a minute and retry once.
- Anything else: say Regeck did not answer and share the site link `https://regeck.tomo-ai.fun`.
