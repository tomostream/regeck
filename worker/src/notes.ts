import type { Env } from "./env";
import type { Note } from "./writer";

export async function saveNote(env: Env, n: Note): Promise<void> {
  await env.DB.prepare("INSERT OR REPLACE INTO notes (id, mint, symbol, created_at, origin, ch1h, json) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)")
    .bind(n.id, n.mint, n.symbol, n.createdAt, n.origin, n.ch1h, JSON.stringify(n))
    .run();
}

export async function getNote(env: Env, id: string): Promise<Note | null> {
  const r = await env.DB.prepare("SELECT json FROM notes WHERE id = ?").bind(id).first<{ json: string }>();
  return r ? (JSON.parse(r.json) as Note) : null;
}

export async function latestForMint(env: Env, mint: string, maxAgeMs: number): Promise<Note | null> {
  const r = await env.DB.prepare("SELECT json FROM notes WHERE mint = ?1 AND created_at > ?2 ORDER BY created_at DESC LIMIT 1").bind(mint, Date.now() - maxAgeMs).first<{ json: string }>();
  return r ? (JSON.parse(r.json) as Note) : null;
}

/** Light card for lists: no candles or fact table. */
export function card(n: Note) {
  return {
    id: n.id,
    mint: n.mint,
    symbol: n.symbol,
    name: n.name,
    image: n.image,
    createdAt: n.createdAt,
    origin: n.origin,
    direction: n.direction,
    headline: n.headline,
    move: n.move,
    summary: n.summary,
    priceUsd: n.priceUsd,
    ch1h: n.ch1h,
    ch24h: n.ch24h,
    spark: n.candles.slice(-36).map((c) => c[1]),
    url: `/n/${n.id}`,
  };
}

export async function feed(env: Env, opts: { limit: number; since?: number; origin?: string }) {
  const rows = await env.DB.prepare(
    `SELECT json FROM notes WHERE created_at > ?1 ${opts.origin ? "AND origin = ?3" : ""} ORDER BY created_at DESC LIMIT ?2`,
  )
    .bind(opts.since ?? 0, opts.limit, ...(opts.origin ? [opts.origin] : []))
    .all<{ json: string }>();
  return (rows.results ?? []).map((r) => card(JSON.parse(r.json) as Note));
}
