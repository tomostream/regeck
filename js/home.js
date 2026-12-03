(function () {
  const { $, el, api } = window.RG;

  // Tools table
  api("/v1/skills").then((d) => {
    const routine = { ask: "Tell me when a token I follow moves", does: "A routine checks the feed every 30 minutes and messages you only when something on your list moved.", data: ["Trending pools", "Watchlist prices"], routine: true };
    const list = [...d.skills];
    const buy = list.findIndex((s) => s.id === "buy_quote");
    const b = buy >= 0 ? list.splice(buy, 1) : [];
    const rows = [...list.slice(0, 1), ...b, routine, ...list.slice(1)];
    $("#toolbody").replaceChildren(...rows.map((s) => el("tr", { class: s.routine ? "routine" : "" }, [el("td", { text: '"' + s.ask + '"' }), el("td", { text: s.does }), el("td", { class: "m", text: s.data.join(" · ") })])));
  }).catch(() => $("#toolbody").replaceChildren(el("tr", {}, [el("td", { colspan: "3", class: "empty", text: "Tools did not load. Refresh to try again." })])));

  // Stats: real counters only.
  api("/v1/stats").then((s) => {
    document.querySelectorAll("#statgrid [data-k]").forEach((b) => (b.textContent = Number(s[b.dataset.k] || 0).toLocaleString("en-US")));
  }).catch(() => document.querySelectorAll("#statgrid [data-k]").forEach((b) => (b.textContent = "0")));

  // Code panels
  const tabs = document.querySelectorAll(".tab");
  const eps = { "p-skill": "skill: regeck", "p-api": "GET /v1/notes/{id}", "p-buy": "wallet.mjs quote" };
  tabs.forEach((t) => t.addEventListener("click", () => {
    tabs.forEach((x) => x.classList.toggle("on", x === t));
    document.querySelectorAll(".panel2").forEach((p) => p.classList.toggle("on", p.id === t.dataset.t));
    $("#ep").textContent = eps[t.dataset.t];
  }));
  const resp = (box, status, body) => box.replaceChildren(el("div", { class: "ok" }, [el("b", { text: status }), el("span", { text: "regeck.gooddevweb3.workers.dev" })]), el("pre", { class: "code", text: body }));
  $("#codeskill").textContent = [
    '## Calls',
    '"Why did $ANSEM move?"   GET /v1/ask?q=<their words>',
    '"Any new moves?"        GET /v1/feed?limit=5',
    '"What is the price?"    GET /v1/prices?mints=<mint>',
    '"Buy 0.1 SOL of $ANSEM"  wallet.mjs quote <mint> 0.1',
    '                        Confirm buy?',
    '                        wallet.mjs buy <mint> 0.1 --yes',
    '',
    '## Rules',
    'Quote numbers exactly as Regeck returns them.',
    'Never claim a trade without a confirmed signature.',
  ].join("\n");
  $("#codebuy").textContent = ["cd ~/regeck-wallet", "", "node wallet.mjs quote 9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump 0.1", "", "# you say yes, then:", "node wallet.mjs buy <mint> 0.1 --yes", "", "# signed on your box with REGECK_WALLET_KEY", "# sent through a public Solana RPC"].join("\n");
  resp($("#respbuy"), "ok", JSON.stringify({ ok: true, spendSol: 0.1, route: ["Meteora DLMM"], priceImpactPct: 0.16, slippagePct: 1.5, out: 368.655246, needsConfirm: true }, null, 2));
  if (window.RGDemo) window.RGDemo.ready.then(({ main: n }) => {
    $("#codeapi").textContent = 'curl "https://regeck.gooddevweb3.workers.dev/v1/notes/' + n.id + '"';
    resp($("#respapi"), "200 OK", JSON.stringify({ symbol: n.symbol, ch1h: n.ch1h, summary: n.summary, facts: n.facts.slice(0, 3).map((f) => ({ label: f.label, value: f.value, source: f.source })) }, null, 2));
    resp($("#respskill"), "reply", "$" + n.symbol + " " + (n.ch1h >= 0 ? "+" : "") + n.ch1h.toFixed(1) + "% this hour.\n\n" + n.summary + "\n\nData by CoinGecko API");
  });
})();
