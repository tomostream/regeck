// Animated Grok Bot chat. Built from the newest real notes on the Worker; the snapshot below is a
// copy of two real notes and a real Jupiter quote, used only if the API cannot be reached.
(function () {
  const body = document.getElementById("chatbody");
  if (!body) return;
  const { el, api, pct, dir } = window.RG;
  const SHOWCASE = "9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump"; // $ANSEM
  const SNAP = {"main": {"id": "ef9d5848ceaa", "symbol": "ANSEM", "mint": "9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump", "ch1h": 0.87, "headline": "What $ANSEM is doing", "summary": "$ANSEM is at $0.0192, +0.9% in the last hour and +8.1% over 24 hours. That is a quiet hour, and nothing in the data stands out as a driver. For context, it moved with its group: 4 of 8 Pump Fun pools are up this hour, with a median of +5.4%.", "facts": [{"label": "Price", "value": "$0.0192"}, {"label": "1h change", "value": "+0.9%"}, {"label": "24h change", "value": "+8.1%"}, {"label": "Top pool liquidity", "value": "$775.2K"}, {"label": "Market cap", "value": "$19.19M"}, {"label": "Volume vs prior hours", "value": "0.3x"}, {"label": "Buy share of volume, 1h", "value": "71%"}, {"label": "Largest trade share, 1h", "value": "15%"}, {"label": "Largest trade", "value": "$998.84"}, {"label": "Solana Meme category, 24h", "value": "+1.9%"}, {"label": "Pump Fun pools up, 1h", "value": "4 of 8"}, {"label": "Pump Fun median, 1h", "value": "+5.4%"}, {"label": "Top 10 holders", "value": "59.5%"}, {"label": "Holders", "value": "153,607"}, {"label": "Mint authority", "value": "revoked"}, {"label": "Freeze authority", "value": "revoked"}, {"label": "GT score", "value": "88"}]}, "ping": {"id": "70ed79555c6b", "symbol": "STONK", "mint": "6GmAFSYs4gk3FDao5FzzySQpPZaWsa4rUJHacpMpUNgx", "ch1h": -14.93, "headline": "Why $STONK is down", "summary": "$STONK is down 14.9% this hour. Sellers led as only 9% of the last 31 minutes of traded volume was buys. The data shows no single clear driver.", "facts": [{"label": "Price", "value": "$0.0648"}, {"label": "1h change", "value": "-14.9%"}, {"label": "24h change", "value": "+57.0%"}, {"label": "Top pool liquidity", "value": "$1.02M"}, {"label": "Market cap", "value": "$49.54M"}, {"label": "Volume vs prior hours", "value": "1.3x"}, {"label": "Buy share of volume, last 31 min", "value": "9%"}, {"label": "Largest trade share, last 31 min", "value": "10%"}, {"label": "Largest trade", "value": "$4.0K"}, {"label": "New pool age", "value": "6 h"}, {"label": "New pool liquidity", "value": "$12.1K"}, {"label": "Rank on CoinGecko top losers, 1h", "value": "#2"}, {"label": "Top 10 holders", "value": "21.1%"}, {"label": "Holders", "value": "117,189"}, {"label": "Mint authority", "value": "revoked"}, {"label": "Freeze authority", "value": "revoked"}, {"label": "GT score", "value": "85"}]}, "quote": {"route": ["Meteora DLMM"], "impact": 0, "slip": 150}};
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
      const latest = (await api("/v1/token/" + SHOWCASE + "/latest")).note;
      const main = await full(latest.id);
      const others = await Promise.all(list.filter((n) => n.symbol !== "TERMINUS" && n.mint !== SHOWCASE).slice(0, 4).map((n) => full(n.id)));
      const notes = [main, ...others];
      const ping = others[0] || main;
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
        el("div", { class: "buyline" }, [el("b", { text: "Buy" }), el("span", { text: 'Right here in chat: say "Buy 0.1 SOL of ' + sym + '", confirm, done. I trade from your own Regeck wallet.' })]),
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
