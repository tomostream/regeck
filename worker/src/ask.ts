import type { Env } from "./env";
import { HttpError } from "./env";
import { cg } from "./cg";
import { buildPack } from "./evidence";
import { bump } from "./metrics";
import { card, latestForMint, saveNote } from "./notes";
import { KNOWN, parsePools, pickMainPool } from "./pools";
import { isMint } from "./util";
import { noteId } from "./watch";
import { composeNote, type Note } from "./writer";

const STOP = new Set("why did does is was the a an of on about price move moved moving pump pumped dump dumped up down today now what whats happening with going token coin solana sol and or to for in at it this that tell me show please hey hi regeck can you check recheck".split(" "));

export function extractQuery(text: string): string | null {
  const t = text.trim();
  const mint = t.match(/[1-9A-HJ-NP-Za-km-z]{32,44}/);
  if (mint && isMint(mint[0])) return mint[0];
  const tick = t.match(/\$([A-Za-z0-9]{2,15})/);
  if (tick) return tick[1];
  const words = t.replace(/[?!.,"']/g, " ").split(/\s+/).filter((w) => /^[A-Za-z0-9]{2,15}$/.test(w) && !STOP.has(w.toLowerCase()));
  return words[0] ?? null;
}

/** Resolve a ticker or name to a Solana mint, preferring the pool with real volume. */
export async function resolveMint(env: Env, q: string): Promise<string> {
  if (isMint(q)) return q;
  const pinned = KNOWN[q.toLowerCase()];
  if (pinned) return pinned;
  const j = await cg<any>(env, `/onchain/search/pools?query=${encodeURIComponent(q)}&network=solana&include=base_token&page=1`, 600);
  const all = parsePools(j);
  const lc = q.toLowerCase();
  const bySymbol = all.filter((p) => p.symbol.toLowerCase() === lc);
  const exact = bySymbol.length ? bySymbol : all.filter((p) => p.name.toLowerCase() === lc);
  if (!exact.length) throw new HttpError(404, "token_not_found", `I could not find a Solana token called ${q}. Try its mint address.`);
  // One live pool per mint, then the token whose pool has the most 24h volume. Stale curves lose.
  const byMint = new Map<string, typeof exact>();
  for (const p of exact) {
    const arr = byMint.get(p.mint) ?? [];
    arr.push(p);
    byMint.set(p.mint, arr);
  }
  const best = [...byMint.values()].map((ps) => pickMainPool(ps)).filter((p): p is NonNullable<typeof p> => !!p);
  best.sort((a, b) => b.vol24h - a.vol24h || b.liquidity - a.liquidity);
  return best[0].mint;
}

export async function ask(env: Env, text: string): Promise<{ answer: string; note: ReturnType<typeof card>; fresh: boolean }> {
  const q = extractQuery(text);
  if (!q) throw new HttpError(400, "no_token", "Name a Solana token, for example: why did $BONK move?");
  const mint = await resolveMint(env, q);
  await bump(env, "question_asked");
  let note: Note | null = await latestForMint(env, mint, 20 * 60_000);
  let fresh = false;
  if (!note) {
    const pack = await buildPack(env, mint);
    note = await composeNote(env, pack, await noteId(mint), "ask");
    await saveNote(env, note);
    await bump(env, "note_generated");
    fresh = true;
  }
  return { answer: note.summary, note: card(note), fresh };
}
