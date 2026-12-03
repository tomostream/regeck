import type { Env } from "./env";
import { cgSoft } from "./cg";
import { isMint, num } from "./util";

export type Tick = { mint: string; priceUsd: number; ch24h: number | null };

/** Latest USD prices for up to 20 Solana mints, from CoinGecko onchain REST. Cached a few seconds. */
export async function pricesFor(env: Env, raw: string[]): Promise<Record<string, Tick>> {
  const mints = [...new Set(raw.filter(isMint))].slice(0, 20);
  if (!mints.length) return {};
  const j = await cgSoft<any>(env, `/onchain/networks/solana/tokens/multi/${mints.join(",")}`, 8);
  const out: Record<string, Tick> = {};
  for (const t of j?.data ?? []) {
    const mint = String(t?.attributes?.address ?? "");
    const priceUsd = num(t?.attributes?.price_usd);
    if (!isMint(mint) || priceUsd <= 0) continue;
    const ch = t?.attributes?.price_change_percentage?.h24;
    out[mint] = { mint, priceUsd, ch24h: ch == null ? null : num(ch) };
  }
  return out;
}
