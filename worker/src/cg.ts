import type { Env } from "./env";
import { HttpError } from "./env";
import { cacheGet, cacheSet } from "./cache";
import { dayKey } from "./util";

/**
 * CoinGecko Pro API client. Every call goes through a shared D1 cache and a daily call budget.
 * The key comes from the COINGECKO_API_KEY Worker secret and is only ever sent as a request header.
 */
const BASE = "https://pro-api.coingecko.com/api/v3";

async function spend(env: Env): Promise<void> {
  const cap = Number(env.DAILY_CALL_BUDGET ?? "6000");
  const row = await env.DB.prepare("INSERT INTO usage (key, day, count) VALUES ('cg', ?1, 1) ON CONFLICT(key, day) DO UPDATE SET count = count + 1 RETURNING count")
    .bind(dayKey())
    .first<{ count: number }>();
  if ((row?.count ?? 0) > cap) throw new HttpError(503, "budget", "Regeck has used today's data budget. Cached notes are still available.");
}

export async function cg<T = any>(env: Env, path: string, ttlSec: number): Promise<T> {
  const key = "cg:" + path;
  const hit = await cacheGet<T>(env, key);
  if (hit) return hit;
  if (!env.COINGECKO_API_KEY) throw new HttpError(503, "no_key", "The data source is not configured.");
  await spend(env);
  let res: Response;
  try {
    res = await fetch(BASE + path, { headers: { accept: "application/json", "x-cg-pro-api-key": env.COINGECKO_API_KEY } });
  } catch {
    const stale = await cacheGet<T>(env, key, true);
    if (stale) return stale;
    throw new HttpError(502, "upstream_unreachable");
  }
  if (res.status === 404) throw new HttpError(404, "not_found");
  if (res.status === 429 || res.status >= 500) {
    const stale = await cacheGet<T>(env, key, true);
    if (stale) return stale;
    throw new HttpError(503, "upstream_busy", "The market data provider is busy. Try again in a minute.");
  }
  if (!res.ok) throw new HttpError(502, "upstream_error", `status ${res.status}`);
  const json = (await res.json()) as T;
  await cacheSet(env, key, json, ttlSec);
  return json;
}

/** Same as cg() but resolves to null instead of throwing, for optional evidence. */
export async function cgSoft<T = any>(env: Env, path: string, ttlSec: number): Promise<T | null> {
  try {
    return await cg<T>(env, path, ttlSec);
  } catch (e) {
    if (e instanceof HttpError && e.code === "budget") throw e;
    return null;
  }
}

/** Public pages a reader can open to check a figure. */
export const links = {
  pool: (pool: string) => `https://www.geckoterminal.com/solana/pools/${pool}`,
  token: (mint: string) => `https://www.geckoterminal.com/solana/tokens/${mint}`,
  coin: (id: string) => `https://www.coingecko.com/en/coins/${id}`,
  category: (id: string) => `https://www.coingecko.com/en/categories/${id}`,
  gtCategory: (id: string) => `https://www.geckoterminal.com/category/${id}`,
  gainers: () => "https://www.coingecko.com/en/crypto-gainers-losers",
  trending: () => "https://www.geckoterminal.com/solana/pools",
};
