import type { Env } from "./env";
import { HttpError } from "./env";
import { SOL_MINT } from "./pools";
import { isMint } from "./util";

const JUP = "https://lite-api.jup.ag/swap/v1";
export const AMOUNTS = ["0.05", "0.1", "0.5"];

export function lamports(sol: string): string {
  const m = String(sol).trim().match(/^(\d{1,6})(?:\.(\d{1,9}))?$/);
  if (!m) throw new HttpError(400, "bad_amount", "Enter an amount of SOL, for example 0.1.");
  const raw = (m[1] + (m[2] ?? "").padEnd(9, "0")).replace(/^0+(?=\d)/, "");
  if (raw === "0") throw new HttpError(400, "bad_amount", "Enter an amount greater than zero.");
  if (BigInt(raw) > 50n * 10n ** 9n) throw new HttpError(400, "bad_amount", "Regeck caps a single buy at 50 SOL.");
  return raw;
}

export async function quote(mint: string, sol: string) {
  if (!isMint(mint)) throw new HttpError(400, "bad_mint");
  const amount = lamports(sol);
  const r = await fetch(`${JUP}/quote?inputMint=${SOL_MINT}&outputMint=${mint}&amount=${amount}&slippageBps=150&restrictIntermediateTokens=true`);
  const q: any = await r.json().catch(() => ({}));
  if (!r.ok || !q.outAmount) throw new HttpError(502, "no_route", q?.error ?? "Jupiter has no route for this token right now.");
  return q;
}

/** Unsigned swap transaction for the buyer's wallet to sign. Regeck never sees a private key. */
export async function buildBuyTx(mint: string, sol: string, account: string): Promise<{ transaction: string; outAmount: string; priceImpactPct: number; route: string[] }> {
  if (!isMint(account)) throw new HttpError(400, "bad_account", "That is not a Solana address.");
  const q = await quote(mint, sol);
  const r = await fetch(`${JUP}/swap`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ quoteResponse: q, userPublicKey: account, wrapAndUnwrapSol: true, dynamicComputeUnitLimit: true, prioritizationFeeLamports: "auto" }),
  });
  const s: any = await r.json().catch(() => ({}));
  if (!r.ok || !s.swapTransaction) throw new HttpError(502, "swap_failed", s?.error ?? "Jupiter could not build the swap.");
  return {
    transaction: s.swapTransaction,
    outAmount: q.outAmount,
    priceImpactPct: Number(q.priceImpactPct ?? 0) * 100,
    route: (q.routePlan ?? []).map((x: any) => x?.swapInfo?.label).filter(Boolean),
  };
}

// ---- Solana Actions (Blinks) --------------------------------------------------------------

export const ACTION_HEADERS: Record<string, string> = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,PUT,OPTIONS",
  "access-control-allow-headers": "Content-Type, Authorization, Content-Encoding, Accept-Encoding, X-Accept-Action-Version, X-Accept-Blockchain-Ids",
  "access-control-expose-headers": "X-Action-Version, X-Blockchain-Ids",
  "x-action-version": "2.4",
  "x-blockchain-ids": "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp",
  "content-type": "application/json",
};

export function actionMeta(origin: string, mint: string, symbol: string, noteUrl: string | null) {
  const base = `${origin}/api/actions/buy?mint=${mint}`;
  return {
    type: "action",
    icon: `${origin}/img/regeck-icon-512.png`,
    title: `Buy $${symbol} with SOL`,
    description: `Swap SOL for $${symbol} through Jupiter. You sign in your own wallet. ${noteUrl ? `Why it moved: ${noteUrl}` : ""}`.trim(),
    label: "Buy",
    links: {
      actions: [
        ...AMOUNTS.map((a) => ({ type: "transaction", label: `${a} SOL`, href: `${base}&amount=${a}` })),
        { type: "transaction", label: "Buy", href: `${base}&amount={amount}`, parameters: [{ name: "amount", label: "SOL amount", type: "number", required: true }] },
      ],
    },
  };
}
