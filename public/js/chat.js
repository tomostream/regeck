// Animated Grok Bot chat. Built from the newest real notes on the Worker; the snapshot below is a
// copy of two real notes and a real Jupiter quote, used only if the API cannot be reached.
(function () {
  const body = document.getElementById("chatbody");
  if (!body) return;
  const { el, api, pct, dir } = window.RG;
  const SNAP = {"main": {"id": "530f54c278e1", "symbol": "TERMINUS", "mint": "6aPXErchjfESVWejxNu4JWM4xdzCMSwooXtgZDrR4rtR", "ch1h": 77.81, "headline": "Why $TERMINUS is up", "summary": "$TERMINUS is up 77.8% this hour. The strongest reason is that trading picked up with last hour's volume in the top pool being 22x the average of the hours before it. The data also shows a new meteora pool opened with $75.0K of liquidity, but it risks being a thin pool with $75.0K of liquidity, so small orders move the price.", "facts": [{"label": "Price", "value": "$0.0005122"}, {"label": "1h change", "value": "+77.8%"}, {"label": "24h change", "value": "+292.1%"}, {"label": "Top pool liquidity", "value": "$75.0K"}, {"label": "Market cap", "value": "$512.2K"}, {"label": "Volume vs prior hours", "value": "22x"}, {"label": "Buy share of volume, last 9 min", "value": "48%"}, {"label": "Largest trade share, last 9 min", "value": "13%"}, {"label": "Largest trade", "value": "$2.1K"}, {"label": "New pool age", "value": "6 h"}, {"label": "New pool liquidity", "value": "$75.0K"}, {"label": "Top 10 holders", "value": "21.6%"}, {"label": "Holders", "value": "3,349"}, {"label": "GT score", "value": "57"}]}, "ping": {"id": "774a8adf77ed", "symbol": "LEAN", "mint": "B2HU7PEkoKmhkMhfZa5tFN3YJdwLeLq6Fg85saoo111", "ch1h": 39.9, "headline": "Why $LEAN is up", "summary": "$LEAN is up 39.9% this hour. The strongest reason is a new meteora-damm-v2 pool opened with $86.9K of liquidity, which adds a fresh place to trade.", "facts": [{"label": "Price", "value": "$0.001386"}, {"label": "1h change", "value": "+39.9%"}, {"label": "24h change", "value": "+251.5%"}, {"label": "Top pool liquidity", "value": "$103.4K"}, {"label": "Market cap", "value": "$1.39M"}, {"label": "Volume vs prior hours", "value": "1.5x"}, {"label": "Buy share of volume, 1h", "value": "63%"}, {"label": "Largest trade share, 1h", "value": "7%"}, {"label": "Largest trade", "value": "$2.1K"}, {"label": "New pool age", "value": "13 h"}, {"label": "New pool liquidity", "value": "$86.9K"}, {"label": "Top 10 holders", "value": "30.5%"}, {"label": "Holders", "value": "995"}, {"label": "Mint authority", "value": "revoked"}, {"label": "Freeze authority", "value": "revoked"}, {"label": "GT score", "value": "70"}]}, "quote": {"route": ["Meteora DLMM Pro"], "impact": 1.1686149076743364, "slip": 150}};
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let run = 0;

  const fact = (n, ...labels) => {
    for (const l of labels) { const f = n.facts.find((x) => x.label.toLowerCase().startsWith(l)); if (f) return f.value; }
    return null;
  };
  const sentences = (t) => t.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/);
  const short = (t) => {
    let out = "";
    for (const x of sentences(t)) { if ((out + " " + x).length > 230 && out) break; out = (out + " " + x).trim(); }
    return out;
  };

  async function load() {
    try {
      const d = await api("/v1/feed?limit=8");
      const list = d.notes || [];
      if (list.length < 1) throw new Error("empty");
      const full = async (id) => (await api("/v1/notes/" + id)).note;
      const notes = await Promise.all(list.slice(0, 5).map((n) => full(n.id)));
      const main = notes[0];
      const ping = notes[1] || main;
      let quote = null;
      try { const q = await api("/v1/buy/quote?mint=" + main.mint + "&amount=0.1"); quote = { route: q.route, impact: q.priceImpactPct, slip: q.slippageBps }; } catch (e) {}
      return { main, ping, quote, notes, feed: list };
    } catch (e) {
      return { main: SNAP.main, ping: SNAP.ping, quote: SNAP.quote };
    }
  }

  const bot = (kids) => el("div", { class: "cm bot" }, [el("div", { class: "who" }, [el("img", { src: "/img/brands/grok-bot.svg", alt: "" }), "Regeck"]), ...[].concat(kids)]);
  const kv = (rows) => el("div", { class: "kv" }, rows.filter((r) => r[1] != null).flatMap(([k, v, c]) => [el("span", { text: k }), el("b", { class: c || "", text: v })]));

  function build(data) {
    const { main: n, ping: p, quote: q } = data;
    const sym = "$" + n.symbol;
    return [
      { side: "welcome", node: () => bot([
        el("p", { text: "Hi, I'm Regeck, by Tomo." }),
        el("p", { text: "I explain why Solana tokens move. Every number links to its source." }),
        el("div", { class: "buyline" }, [el("b", { text: "Buy" }), el("span", { text: 'Right here in chat: say "Buy 0.1 SOL of $BONK", confirm, done. I trade from your own Regeck wallet.' })]),
        el("p", { class: "tools", text: "Also ask: why it moved, search, latest moves, chart, price, categories, insights, news, holders and flags, trending." }),
        el("a", { class: "act", href: "https://regeck.tomo-ai.fun/", text: "regeck.tomo-ai.fun" }),
      ]) },
      { side: "me", node: () => el("div", { class: "cm me", text: "Why did " + sym + " move?" }) },
      { side: "bot", node: () => bot([
        el("p", { text: short(n.summary) }),
        kv([
          ["Price, 1h", pct(n.ch1h), dir(n.ch1h)],
          ["Volume vs prior hours", fact(n, "volume vs")],
          ["Buy share of volume", fact(n, "buy share")],
          ["Top pool liquidity", fact(n, "top pool liq")],
          ["News", fact(n, "news")],
        ]),
        el("span", { class: "act", text: "Open the full note" }),
      ]) },
      { side: "me", node: () => el("div", { class: "cm me", text: "Buy 0.1 SOL of " + sym }) },
      { side: "bot", node: () => bot([
        el("p", { text: "Jupiter quote for 0.1 SOL of " + sym + "." }),
        q ? kv([["Route", (q.route || []).join(" > ") || "Jupiter"], ["Price impact", q.impact.toFixed(2) + "%"], ["Slippage limit", (q.slip / 100).toFixed(1) + "%"]]) : null,
        el("p", { text: "Confirm buy?" }),
        el("div", { class: "acts" }, [el("span", { class: "act solid", text: "Yes, buy" }), el("span", { class: "act", text: "Cancel" })]),
      ]) },
      { side: "me", node: () => el("div", { class: "cm me", text: "Yes" }) },
      { side: "bot", node: () => bot([
        el("p", { text: "Done. Signed from your Regeck wallet and confirmed on Solana." }),
        kv([["Status", "Confirmed", "up"], ["Spent", "0.1 SOL"]]),
        el("span", { class: "act", text: "View tx on Solscan" }),
      ]) },
      { side: "ping", node: () => el("div", { class: "cm bot ping" }, [
        el("div", { class: "who" }, [el("img", { src: "/img/brands/grok-bot.svg", alt: "" }), "Routine, every 30 min"]),
        el("p", { text: "$" + p.symbol + " is " + pct(p.ch1h) + " this hour. " + (sentences(p.summary)[1] || "") }),
        el("span", { class: "act", text: "Read why" }),
      ]) },
    ];
  }

  const fit = () => { while (body.scrollHeight > body.clientHeight + 1 && body.children.length > 1) body.firstElementChild.remove(); };
  const typing = () => el("div", { class: "cm bot typing", "aria-hidden": "true" }, [el("i"), el("i"), el("i")]);

  async function play(steps, my) {
    while (run === my) {
      body.replaceChildren();
      await wait(700);
      for (const s of steps) {
        if (run !== my) return;
        if (s.side === "welcome") { body.append(s.node()); await wait(4200); continue; }
        if (s.side === "me") await wait(900);
        else {
          const t = typing();
          body.append(t);
          fit();
          await wait(s.side === "ping" ? 1100 : 1500);
          t.remove();
        }
        body.append(s.node());
        fit();
        await wait(s.side === "me" ? 600 : 2600);
      }
      await wait(4200);
    }
  }

  const ready = load();
  window.RGDemo = { ready };
  ready.then((data) => {
    const steps = build(data);
    if (reduce) { steps.forEach((s) => body.append(s.node())); body.classList.add("static"); return; }
    play(steps, ++run);
  });
})();
