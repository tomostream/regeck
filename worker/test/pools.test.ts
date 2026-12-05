import assert from "node:assert/strict";
import { test } from "node:test";
import { pickMainPool, type Pool } from "../src/pools.ts";
import { cleanHolders } from "../src/evidence.ts";

const p = (over: Partial<Pool>): Pool => ({
  pool: "x", mint: "m", symbol: "T", name: "T", dex: "pumpswap",
  priceUsd: 1, ch5m: 0, ch1h: 0, ch6h: 0, ch24h: 0, vol1h: 0, vol24h: 0,
  liquidity: 0, mcap: null, fdv: null, createdAt: null, buys1h: 0, sells1h: 0, ...over,
});

test("drops the pump-fun curve when a migrated pool exists, even if the curve has more reserve", () => {
  const curve = p({ pool: "9FqqtFt5XRRz59ro7QftHdXtX9jdCGXx2MHTh188qdEC", dex: "pump-fun", liquidity: 5990, vol24h: 0, fdv: 28300, priceUsd: 0.000028 });
  const live = p({ pool: "4ifMsRTMGWZPWmGfqeQQsNQBhzrev5zZRbZEGRTCdVw9", dex: "pumpswap", liquidity: 3171, vol24h: 573, fdv: 4471, priceUsd: 0.00000447 });
  const top = pickMainPool([curve, live]);
  assert.equal(top?.pool, live.pool);
});

test("drops a zero-volume pool when another pool is trading", () => {
  const dead = p({ pool: "dead", dex: "raydium", liquidity: 9000, vol24h: 0 });
  const live = p({ pool: "live", dex: "orca", liquidity: 1000, vol24h: 50 });
  assert.equal(pickMainPool([dead, live])?.pool, "live");
});

test("ranks by 24h volume, then liquidity", () => {
  const a = p({ pool: "a", vol24h: 100, liquidity: 500 });
  const b = p({ pool: "b", vol24h: 200, liquidity: 100 });
  const c = p({ pool: "c", vol24h: 200, liquidity: 400 });
  assert.equal(pickMainPool([a, b, c])?.pool, "c");
});

test("keeps the curve if it is the only pool", () => {
  const curve = p({ pool: "only", dex: "pump-fun", liquidity: 2000, vol24h: 0 });
  assert.equal(pickMainPool([curve])?.pool, "only");
});

test("prefers the token endpoint pool when it survives the filters", () => {
  const a = p({ pool: "a", vol24h: 800, liquidity: 1000 });
  const b = p({ pool: "b", vol24h: 100, liquidity: 2000 });
  assert.equal(pickMainPool([a, b], "b")?.pool, "b");
  assert.equal(pickMainPool([a, b], "solana_b")?.pool, "b");
});

test("ignores a preferred pool that is a stale curve or has no volume", () => {
  const curve = p({ pool: "curve", dex: "pump-fun", liquidity: 9000, vol24h: 0 });
  const live = p({ pool: "live", dex: "pumpswap", liquidity: 1000, vol24h: 80 });
  assert.equal(pickMainPool([curve, live], "curve")?.pool, "live");
});

test("cleanHolders drops pool, curve and burn addresses and relabels the rest", () => {
  const pool = "4ifMsRTMGWZPWmGfqeQQsNQBhzrev5zZRbZEGRTCdVw9";
  const raw = [
    { address: pool, percentage: 40, label: null },
    { address: "Wallet1111111111111111111111111111111111111", percentage: 20, label: "Bonding Curve" },
    { address: "1nc1nerator11111111111111111111111111111111", percentage: 10 },
    { address: "Abcdef1111111111111111111111111111111111111", percentage: 15 },
    { address: "Xyzzzz1111111111111111111111111111111111111", percentage: 8 },
  ];
  const out = cleanHolders(raw, [pool, "9FqqtFt5XRRz59ro7QftHdXtX9jdCGXx2MHTh188qdEC"]);
  assert.equal(out.excluded, 3);
  assert.equal(out.used, 2);
  assert.equal(out.top10, 23);
  assert.equal(out.top1, 15);
});
