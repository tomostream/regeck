import type { Env } from "./env";

export const PUBLIC_EVENTS = ["page_view", "buy_opened", "blink_opened"] as const;
export type MetricEvent = "page_view" | "buy_opened" | "blink_opened" | "question_asked" | "note_generated" | "template_install" | "routine_run" | "buy_tx_built";

export async function bump(env: Env, event: MetricEvent, by = 1): Promise<void> {
  await env.DB.prepare("INSERT INTO metrics (event, n) VALUES (?1, ?2) ON CONFLICT(event) DO UPDATE SET n = n + ?2").bind(event, by).run();
}

/** One install counts once, however many times the template pings. */
export async function registerInstall(env: Env, installId: string): Promise<boolean> {
  const r = await env.DB.prepare("INSERT OR IGNORE INTO installs (install_id, created_at) VALUES (?1, ?2)").bind(installId, Date.now()).run();
  if (r.meta.changes) await bump(env, "template_install");
  return !!r.meta.changes;
}

export async function stats(env: Env) {
  const rows = await env.DB.prepare("SELECT event, n FROM metrics").all<{ event: string; n: number }>();
  const m = Object.fromEntries((rows.results ?? []).map((r) => [r.event, r.n]));
  const first = await env.DB.prepare("SELECT MIN(created_at) AS t FROM notes").first<{ t: number | null }>();
  return {
    installs: m.template_install ?? 0,
    questions: m.question_asked ?? 0,
    notes: m.note_generated ?? 0,
    pageViews: m.page_view ?? 0,
    buyOpens: (m.buy_opened ?? 0) + (m.blink_opened ?? 0),
    routineRuns: m.routine_run ?? 0,
    since: first?.t ?? null,
  };
}
