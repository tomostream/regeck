(function () {
  const { $, el, api } = window.RG;

  // Gentle parallax on the hero photo.
  const img = $("#heroimg");
  if (img && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    addEventListener("scroll", () => {
      const y = Math.min(scrollY, 800);
      img.style.transform = `scale(1.04) translateY(${y * 0.12}px)`;
    }, { passive: true });
  }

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

})();
