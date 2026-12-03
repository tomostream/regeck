import type { Env } from "./env";
import { cacheSet } from "./cache";
import { cg, cgSoft } from "./cg";
import { buildPack } from "./evidence";
import { bump } from "./metrics";
import { saveNote } from "./notes";
import { parsePools, SKIP, volumeMultiple, WATCH, type Pool } from "./pools";
import { sha256hex } from "./util";
import { composeNote } from "./writer";

const MOVE_PCT_TRENDING = 10; // long-tail tokens: a sharp move
const MOVE_PCT_WATCH = 5; // well-known tokens: smaller moves still matter
const MIN_LIQ = 75_000;
const MIN_TRADES_1H = 150;
const COOLDOWN_MS = 6 * 3600_000; // one note per token per six hours
const MAX_NOTES_PER_RUN = 2;

export async function noteId(mint: string, t = Date.now()): Promise<string> {
  return (await sha256hex(`${mint}|${Math.floor(t / 600_000)}`)).slice(0, 12);
}

/** Candidates worth explaining, strongest first. Pure, so it is easy to test. */
export function pickMovers(trending: Pool[], watched: Pool[], fresh: Pool[] = []): Pool[] {
  const seen = new Set<string>();
  const out: { p: Pool; score: number }[] = [];
  const consider = (p: Pool, minMove: number) => {
    if (SKIP.has(p.mint) || seen.has(p.mint) || p.priceUsd <= 0) return;
    if (p.liquidity < MIN_LIQ || p.buys1h + p.sells1h < MIN_TRADES_1H) return;
    if (Math.abs(p.ch1h) < minMove) return;
    if (p.createdAt && Date.now() - p.createdAt < 6 * 3600_000) return; // brand-new launches are noise
    seen.add(p.mint);
    out.push({ p, score: Math.abs(p.ch1h) * Math.log10(10 + p.vol1h) * (volumeMultiple(p) >= 2 ? 1.3 : 1) });
  };
  for (const p of watched) consider(p, MOVE_PCT_WATCH);
  for (const p of trending) consider(p, MOVE_PCT_TRENDING);
  for (const p of fresh) consider(p, MOVE_PCT_TRENDING);
  return out.sort((a, b) => b.score - a.score).map((x) => x.p);
}

async function watchedPools(env: Env): Promise<Pool[]> {
  const j = await cg<any>(env, `/onchain/networks/solana/tokens/multi/${WATCH.join(",")}?include=top_pools`, 240);
  const inc: any[] = j?.included ?? [];
  const pools = parsePools({ data: inc.filter((x) => x?.type === "pool"), included: [] });
  const best = new Map<string, Pool>();
  for (const tok of j?.data ?? []) {
    const mint: string = tok?.attributes?.address;
    const p = pools.filter((x) => x.mint === mint).sort((a, b) => b.liquidity - a.liquidity)[0];
    if (p) best.set(mint, { ...p, symbol: tok.attributes.symbol ?? p.symbol, name: tok.attributes.name ?? p.name });
  }
  return [...best.values()];
}

export async function runWatch(env: Env): Promise<{ scanned: number; created: string[] }> {
  const [trend, watched, mega] = await Promise.all([
    cg<any>(env, "/onchain/networks/solana/trending_pools?include=base_token&duration=1h&page=1", 240),
    watchedPools(env).catch(() => [] as Pool[]),
    // New-pool scan. Megafilter's no_honeypot check is not supported on Solana, so it is not used.
    cgSoft<any>(env, "/onchain/pools/megafilter?networks=solana&page=1&sort=pool_created_at_desc&reserve_in_usd_min=75000&pool_created_hour_min=6&pool_created_hour_max=72&include=base_token", 240).catch(() => null),
  ]);
  const trending = parsePools(trend);
  const fresh = parsePools(mega);
  const movers = pickMovers(trending, watched, fresh);
  const created: string[] = [];
  for (const p of movers) {
    if (created.length >= MAX_NOTES_PER_RUN) break;
    const recent = await env.DB.prepare("SELECT 1 FROM notes WHERE mint = ?1 AND origin = 'watch' AND created_at > ?2").bind(p.mint, Date.now() - COOLDOWN_MS).first();
    if (recent) continue;
    try {
      const pack = await buildPack(env, p.mint);
      const note = await composeNote(env, pack, await noteId(p.mint), "watch");
      await saveNote(env, note);
      await bump(env, "note_generated");
      created.push(note.id);
    } catch (e) {
      console.error("note failed", p.symbol, String(e));
    }
  }
  await cacheSet(env, "watch:last", { at: Date.now(), scanned: trending.length + watched.length + fresh.length, trending: trending.length, watchlist: watched.length, megafilter: fresh.length, movers: movers.length, created: created.length, honeypotCheck: false, note: "Megafilter no_honeypot is not supported on Solana, so it was not applied." }, 86400);
  return { scanned: trending.length + watched.length + fresh.length, created };
}
