(function () {
  const { $, el, api, credit, noteRow } = window.RG;

  // Gentle parallax on the hero photo.
  const img = $("#heroimg");
  if (img && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    addEventListener("scroll", () => {
      const y = Math.min(scrollY, 800);
      img.style.transform = `scale(1.04) translateY(${y * 0.12}px)`;
    }, { passive: true });
  }

  // Feed (read only)
  let shown = 0;
  let all = [];
  async function loadFeed() {
    const list = $("#feedlist");
    try {
      const d = await api("/v1/feed?limit=30");
      all = d.notes || [];
      list.replaceChildren();
      if (!all.length) list.append(el("div", { class: "empty", text: "No notes yet. Regeck checks the market every five minutes, so the first one is on its way." }));
      else { shown = 0; more(); }
      $("#feedcredit").replaceWith(credit());
      if (window.RGLive) window.RGLive.watch(all.map((n) => n.mint));
    } catch (e) {
      list.replaceChildren(el("div", { class: "empty" }, [el("span", { text: "The feed did not load. " }), el("button", { class: "pill", text: "Retry", onclick: loadFeed })]));
    }
  }
  function more() {
    const list = $("#feedlist");
    const next = all.slice(shown, shown + 8);
    next.forEach((n) => list.append(noteRow(n)));
    shown += next.length;
    $("#more").hidden = shown >= all.length;
  }
  $("#more").addEventListener("click", more);

  // Skills
  api("/v1/skills").then((d) => {
    const routine = { ask: "Tell me when a token I follow moves", does: "A routine checks the feed every 30 minutes and messages you only when something on your list moved. It keeps running while you are away.", data: ["Trending pools", "Watchlist prices"], routine: true };
    const list = [...d.skills];
    const buy = list.findIndex((s) => s.id === "buy_quote");
    const first = buy >= 0 ? list.splice(buy, 1) : [];
    $("#skilllist").replaceChildren(...[...list.slice(0, 1), ...first, routine, ...list.slice(1)].map((s) => el("div", { class: "skill" + (s.routine ? " routine" : "") }, [el("div", { class: "q", text: '"' + s.ask + '"' }), el("div", { class: "d", text: s.does }), el("div", { class: "s", text: s.data.join(" · ") })])));
  }).catch(() => $("#skilllist").replaceChildren(el("div", { class: "empty", text: "Skills did not load. Refresh to try again." })));

  // Stats: real counters only.
  api("/v1/stats").then((s) => {
    document.querySelectorAll("#statgrid [data-k]").forEach((b) => (b.textContent = Number(s[b.dataset.k] || 0).toLocaleString("en-US")));
  }).catch(() => document.querySelectorAll("#statgrid [data-k]").forEach((b) => (b.textContent = "0")));

  if (window.RGLive) window.RGLive.on((tick) => {
    document.querySelectorAll('[data-px="' + tick.mint + '"]').forEach((n) => { n.textContent = window.RG.usd(tick.priceUsd); });
  });
  loadFeed();
})();
