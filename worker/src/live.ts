import type { Env } from "./env";
import { isMint } from "./util";
import { pricesFor, type Tick } from "./prices";

const CHANNEL = JSON.stringify({ channel: "OnchainSimpleTokenPrice" });
const MAX_MINTS = 15;
const REST_MS = 10_000;
const WS_CREDIT_CAP_PER_MIN = 80; // if CoinGecko ticks faster than this, fall back to REST for a bit

/**
 * One hub holds the CoinGecko WebSocket (Analyst plans allow 10 connections).
 * Browsers talk to this Worker; the CoinGecko key never leaves the server.
 * If the socket drops or ticks too fast for the credit budget, clients get REST polls instead.
 */
export class PriceHub {
  private clients = new Map<WebSocket, Set<string>>();
  private cg: WebSocket | null = null;
  private subscribed = "";
  private poll: ReturnType<typeof setInterval> | null = null;
  private restOnlyUntil = 0;
  private ticks = 0;
  private tickWindow = Date.now();

  constructor(private ctx: DurableObjectState, private env: Env) {}

  async fetch(req: Request): Promise<Response> {
    if (req.headers.get("Upgrade") !== "websocket") {
      return new Response("Upgrade required", { status: 426 });
    }
    const pair = new WebSocketPair();
    const sock = pair[1];
    sock.accept();
    this.clients.set(sock, new Set());
    sock.send(JSON.stringify({ type: "hello", credit: "Data by CoinGecko API" }));
    sock.addEventListener("message", (ev) => {
      void this.onClient(sock, String((ev as MessageEvent).data)).catch(() => undefined);
    });
    sock.addEventListener("close", () => this.drop(sock));
    sock.addEventListener("error", () => this.drop(sock));
    this.ensurePoll();
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  private async onClient(sock: WebSocket, raw: string) {
    let body: any;
    try {
      body = JSON.parse(raw);
    } catch {
      return;
    }
    const next = new Set((Array.isArray(body?.sub) ? body.sub : []).filter((m: unknown) => typeof m === "string" && isMint(m)).slice(0, MAX_MINTS) as string[]);
    this.clients.set(sock, next);
    const snap = await pricesFor(this.env, [...next]);
    sock.send(JSON.stringify({ type: "snap", prices: snap, source: "rest" }));
    await this.syncCg();
  }

  private drop(sock: WebSocket) {
    this.clients.delete(sock);
    try {
      sock.close();
    } catch {
      /* already closed */
    }
    if (!this.clients.size) {
      this.closeCg();
      if (this.poll) {
        clearInterval(this.poll);
        this.poll = null;
      }
    } else {
      void this.syncCg();
    }
  }

  private wanted(): string[] {
    const s = new Set<string>();
    for (const set of this.clients.values()) for (const m of set) s.add(m);
    return [...s].slice(0, MAX_MINTS);
  }

  private broadcast(msg: unknown, mint?: string) {
    const text = JSON.stringify(msg);
    for (const [sock, set] of this.clients) {
      if (mint && !set.has(mint)) continue;
      try {
        sock.send(text);
      } catch {
        this.drop(sock);
      }
    }
  }

  private source(): "ws" | "rest" {
    return this.cg && Date.now() >= this.restOnlyUntil ? "ws" : "rest";
  }

  private ensurePoll() {
    if (this.poll) return;
    this.poll = setInterval(() => void this.pollRest(), REST_MS);
  }

  private async pollRest() {
    const mints = this.wanted();
    if (!mints.length) return;
    try {
      const snap = await pricesFor(this.env, mints);
      this.broadcast({ type: "snap", prices: snap, source: this.source() });
    } catch {
      /* next tick */
    }
  }

  private closeCg() {
    const ws = this.cg;
    this.cg = null;
    this.subscribed = "";
    if (!ws) return;
    try {
      ws.close();
    } catch {
      /* ignore */
    }
  }

  private async syncCg() {
    const mints = this.wanted();
    if (!mints.length || Date.now() < this.restOnlyUntil || !this.env.COINGECKO_API_KEY) {
      this.closeCg();
      this.broadcast({ type: "status", source: "rest", live: true });
      return;
    }
    if (!this.cg) {
      const ok = await this.openCg();
      if (!ok) {
        this.broadcast({ type: "status", source: "rest", live: true });
        return;
      }
    }
    const key = mints.slice().sort().join(",");
    if (key === this.subscribed) return;
    this.subscribed = key;
    const ids = mints.map((m) => "solana:" + m);
    this.cg!.send(
      JSON.stringify({
        command: "message",
        identifier: CHANNEL,
        data: JSON.stringify({ "network_id:token_addresses": ids, action: "set_tokens" }),
      }),
    );
    this.broadcast({ type: "status", source: "ws", live: true });
  }

  private async openCg(): Promise<boolean> {
    try {
      const res = await fetch("https://stream.coingecko.com/v1", {
        headers: { Upgrade: "websocket", "x-cg-pro-api-key": this.env.COINGECKO_API_KEY! },
      });
      const ws = (res as { webSocket?: WebSocket }).webSocket;
      if (!ws) return false;
      ws.accept();
      this.cg = ws;
      ws.addEventListener("message", (ev) => this.onCg(String((ev as MessageEvent).data)));
      ws.addEventListener("close", () => {
        if (this.cg === ws) {
          this.cg = null;
          this.subscribed = "";
          this.broadcast({ type: "status", source: "rest", live: true });
        }
      });
      ws.addEventListener("error", () => {
        if (this.cg === ws) this.closeCg();
      });
      ws.send(JSON.stringify({ command: "subscribe", identifier: CHANNEL }));
      return true;
    } catch {
      this.closeCg();
      return false;
    }
  }

  private onCg(raw: string) {
    let msg: any;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    // ActionCable wrappers put the payload on `message`.
    const d = msg?.message && typeof msg.message === "object" ? msg.message : msg;
    if (d?.c !== "G1" || d?.n !== "solana" || !d.ta) return;
    const mint = String(d.ta);
    if (!isMint(mint)) return;
    const now = Date.now();
    if (now - this.tickWindow > 60_000) {
      this.tickWindow = now;
      this.ticks = 0;
    }
    if (++this.ticks > WS_CREDIT_CAP_PER_MIN) {
      this.restOnlyUntil = now + 5 * 60_000;
      this.closeCg();
      this.broadcast({ type: "status", source: "rest", live: true });
      return;
    }
    const tick: Tick = { mint, priceUsd: Number(d.p), ch24h: d.pp == null ? null : Number(d.pp) };
    if (!Number.isFinite(tick.priceUsd) || tick.priceUsd <= 0) return;
    this.broadcast({ type: "tick", ...tick, source: "ws", t: (d.t ?? 0) * 1000 || now }, mint);
  }
}
