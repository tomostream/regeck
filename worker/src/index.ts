import { Hono } from "hono";
import { cors } from "hono/cors";
import type { Env } from "./env";
import { HttpError } from "./env";
import { ask } from "./ask";
import { ACTION_HEADERS, actionMeta, AMOUNTS, buildBuyTx, quote } from "./buy";
import { cacheGet, cacheSweep } from "./cache";
import { bump, PUBLIC_EVENTS, registerInstall, stats } from "./metrics";
import { card, feed, getNote, latestForMint, saveNote } from "./notes";
import { buildPack } from "./evidence";
import { composeNote } from "./writer";
import { SKILLS } from "./skills";
import { isMint } from "./util";
import { pricesFor } from "./prices";
import { tokenCard } from "./token";
import { runWatch } from "./watch";
export { PriceHub } from "./live";

type App = { Bindings: Env };
const app = new Hono<App>();

app.use("/v1/*", cors({ origin: "*", allowHeaders: ["content-type", "x-regeck-client"], allowMethods: ["GET", "POST", "OPTIONS"], maxAge: 86400 }));

// Per-isolate shield against loops and scrapers.
const hits = new Map<string, { n: number; t: number }>();
const limit = (ip: string, bucket: string, cap: number) => {
  const k = ip + "|" + bucket;
  const t = Date.now();
  const h = hits.get(k);
  if (!h || t - h.t > 60_000) hits.set(k, { n: 1, t });
  else if (++h.n > cap) throw new HttpError(429, "rate_limited", "Slow down a little and try again in a minute.");
  if (hits.size > 5000) hits.clear();
};

app.onError((err, c) => {
  if (err instanceof HttpError) {
    const headers = c.req.path.startsWith("/api/actions") ? ACTION_HEADERS : undefined;
    return c.json({ error: err.code, message: err.message }, err.status as 400, headers);
  }
  console.error(err);
  return c.json({ error: "server_error", message: "Something broke on our side." }, 500);
});

const json = async (c: { req: { json(): Promise<any> } }) => {
  try {
    const b = await c.req.json();
    return b && typeof b === "object" ? b : {};
  } catch {
    throw new HttpError(400, "bad_json");
  }
};
const ip = (c: any) => c.req.header("cf-connecting-ip") ?? "local";

// ---- API ------------------------------------------------------------------

app.get("/v1/health", async (c) => {
  const last = await cacheGet(c.env, "watch:last", true);
  return c.json({ ok: true, data: c.env.COINGECKO_API_KEY ? "coingecko-pro" : "none", ai: !!c.env.AI, lastWatch: last, now: Date.now() });
});

app.get("/v1/feed", async (c) => {
  const since = Number(c.req.query("since") ?? 0) || 0;
  const lim = Math.min(Math.max(Number(c.req.query("limit") ?? 20) || 20, 1), 50);
  const origin = c.req.query("origin") === "watch" ? "watch" : undefined;
  if (c.req.header("x-regeck-client") === "grok-bot-routine") await bump(c.env, "routine_run");
  return c.json({ notes: await feed(c.env, { limit: lim, since, origin }), credit: "Data by CoinGecko API" });
});

app.get("/v1/notes/:id", async (c) => {
  let n = await getNote(c.env, c.req.param("id").slice(0, 20));
  if (!n) throw new HttpError(404, "not_found", "That note does not exist.");
  let token = null;
  try { token = await tokenCard(c.env, n.mint); } catch { token = null; }
  // Old notes may still point at a dead bonding curve or a quieter pool. Rebuild in place.
  if (token?.pool && n.pool && token.pool !== n.pool) {
    try {
      const pack = await buildPack(c.env, n.mint);
      n = await composeNote(c.env, pack, n.id, n.origin);
      await saveNote(c.env, n);
    } catch (e) {
      console.error("note refresh failed", n.id, String(e));
    }
  }
  return c.json({ note: n, token, credit: "Data by CoinGecko API" });
});

app.get("/v1/token/:mint/latest", async (c) => {
  const m = c.req.param("mint");
  if (!isMint(m)) throw new HttpError(400, "bad_mint");
  const n = await latestForMint(c.env, m, 7 * 86400_000);
  return c.json({ note: n ? card(n) : null });
});

app.get("/v1/token/:mint", async (c) => {
  const m = c.req.param("mint");
  if (!isMint(m)) throw new HttpError(400, "bad_mint");
  limit(ip(c), "token", 30);
  return c.json({ token: await tokenCard(c.env, m), credit: "Data by CoinGecko API" });
});

const handleAsk = async (c: any, q: string) => {
  limit(ip(c), "ask", 12);
  if (!q || q.length > 200) throw new HttpError(400, "bad_question", "Ask about one Solana token, for example: why did $BONK move?");
  const out = await ask(c.env, q);
  return c.json({ ...out, credit: "Data by CoinGecko API" });
};
app.get("/v1/ask", (c) => handleAsk(c, String(c.req.query("q") ?? "")));
app.post("/v1/ask", async (c) => handleAsk(c, String((await json(c)).q ?? "")));

app.get("/v1/skills", (c) => c.json({ skills: SKILLS }));

app.get("/v1/stats", async (c) => c.json(await stats(c.env)));

app.get("/v1/prices", async (c) => {
  const mints = String(c.req.query("mints") ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  return c.json({ prices: await pricesFor(c.env, mints), source: "rest", credit: "Data by CoinGecko API" });
});


app.post("/v1/metrics", async (c) => {
  limit(ip(c), "metrics", 60);
  const b = await json(c);
  const ev = String(b.event ?? "");
  if (!(PUBLIC_EVENTS as readonly string[]).includes(ev)) throw new HttpError(400, "bad_event");
  await bump(c.env, ev as (typeof PUBLIC_EVENTS)[number]);
  return c.json({ ok: true });
});

app.post("/v1/install", async (c) => {
  limit(ip(c), "install", 10);
  const b = await json(c);
  const id = String(b.installId ?? "");
  if (!/^[A-Za-z0-9_-]{12,64}$/.test(id)) throw new HttpError(400, "bad_install_id", "installId must be 12 to 64 letters, digits, - or _.");
  const fresh = await registerInstall(c.env, id);
  return c.json({ ok: true, counted: fresh });
});

app.get("/v1/buy/quote", async (c) => {
  limit(ip(c), "buy", 30);
  const q = await quote(String(c.req.query("mint") ?? ""), String(c.req.query("amount") ?? "0.1"));
  return c.json({ inAmount: q.inAmount, outAmount: q.outAmount, priceImpactPct: Number(q.priceImpactPct ?? 0) * 100, route: (q.routePlan ?? []).map((x: any) => x?.swapInfo?.label).filter(Boolean), slippageBps: q.slippageBps });
});

app.post("/v1/buy/tx", async (c) => {
  limit(ip(c), "buy", 30);
  const b = await json(c);
  const out = await buildBuyTx(String(b.mint ?? ""), String(b.amount ?? ""), String(b.account ?? ""));
  await bump(c.env, "buy_tx_built");
  return c.json(out);
});

// ---- Solana Actions -------------------------------------------------------

app.get("/actions.json", (c) => c.json({ rules: [{ pathPattern: "/api/actions/**", apiPath: "/api/actions/**" }] }, 200, ACTION_HEADERS));
app.options("/api/actions/*", () => new Response(null, { headers: ACTION_HEADERS }));
app.get("/api/actions/buy", async (c) => {
  const mint = String(c.req.query("mint") ?? "");
  if (!isMint(mint)) throw new HttpError(400, "bad_mint", "Add ?mint= with a Solana token mint.");
  const n = await latestForMint(c.env, mint, 30 * 86400_000);
  const origin = new URL(c.req.url).origin;
  await bump(c.env, "blink_opened");
  return c.json(actionMeta(origin, mint, n?.symbol ?? "token", n ? `${origin}/n/${n.id}` : null), 200, ACTION_HEADERS);
});
app.post("/api/actions/buy", async (c) => {
  const mint = String(c.req.query("mint") ?? "");
  const amount = String(c.req.query("amount") ?? AMOUNTS[1]);
  const b = await json(c);
  const out = await buildBuyTx(mint, amount, String(b.account ?? ""));
  await bump(c.env, "buy_tx_built");
  return c.json({ type: "transaction", transaction: out.transaction, message: `Swap ${amount} SOL through Jupiter. Check the amounts in your wallet before you sign.` }, 200, ACTION_HEADERS);
});

// ---- Pages ----------------------------------------------------------------

app.get("/n/:id", (c) => c.env.ASSETS.fetch(new Request(new URL("/note", c.req.url))));
app.all("/v1/*", () => {
  throw new HttpError(404, "not_found");
});
app.all("*", (c) => c.env.ASSETS.fetch(c.req.raw));

export default {
  fetch(req: Request, env: Env, ctx: ExecutionContext) {
    if (new URL(req.url).pathname === "/v1/live") {
      return env.PRICES.get(env.PRICES.idFromName("hub")).fetch(req);
    }
    return app.fetch(req, env, ctx);
  },
  async scheduled(_e: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(
      (async () => {
        try {
          await runWatch(env);
        } catch (e) {
          console.error("watch failed", String(e));
        }
        await cacheSweep(env).catch(() => undefined);
      })(),
    );
  },
} satisfies ExportedHandler<Env>;
