(function () {
  const { $, el, api, ago, credit, noteRow } = window.RG;
  const SUGGEST = ["Why did $BONK move?", "Why did $WIF move?", "What is $JUP doing?", "Why did $POPCAT move?"];

  // Gentle parallax on the hero photo.
  const img = $("#heroimg");
  if (img && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    addEventListener("scroll", () => {
      const y = Math.min(scrollY, 800);
      img.style.transform = `scale(1.04) translateY(${y * 0.12}px)`;
    }, { passive: true });
  }

  // Feed
  let shown = 0;
  let all = [];
  async function loadFeed() {
    const list = $("#feedlist");
    try {
      const d = await api("/v1/feed?limit=30");
      all = d.notes || [];
      list.replaceChildren();
      if (!all.length) {
        list.append(el("div", { class: "empty", text: "No notes yet. Regeck checks the market every five minutes, so the first one is on its way. Ask about a token below in the meantime." }));
      } else {
        shown = 0;
        more();
      }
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

  // Ask
  const thread = $("#thread");
  const form = $("#askform");
  function bubble(cls, kids) {
    const b = el("div", { class: "msg " + cls }, kids);
    thread.insertBefore(b, form);
    return b;
  }
  async function ask(q) {
    q = q.trim();
    if (!q) return;
    bubble("me", [el("span", { text: q })]);
    const wait = bubble("bot", [el("div", { class: "who" }, [el("img", { src: "/img/regeck-mark.svg", alt: "" }), "Regeck"]), el("span", { class: "dots" }, [el("i"), el("i"), el("i")])]);
    try {
      const d = await api("/v1/ask?q=" + encodeURIComponent(q));
      wait.replaceChildren(
        el("div", { class: "who" }, [el("img", { src: "/img/regeck-mark.svg", alt: "" }), "Regeck"]),
        el("p", { text: d.answer }),
        el("a", { class: "more", href: d.note.url, text: "Open the full note with sources" }),
      );
      loadFeed();
    } catch (e) {
      wait.classList.add("err");
      wait.replaceChildren(el("div", { class: "who" }, [el("img", { src: "/img/regeck-mark.svg", alt: "" }), "Regeck"]), el("p", { text: e.message }));
    }
  }
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = form.q.value;
    form.q.value = "";
    ask(q);
  });
  $("#heroask").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = e.target.q.value;
    e.target.q.value = "";
    document.getElementById("ask").scrollIntoView({ behavior: "smooth" });
    ask(q);
  });
  const chips = $("#chips");
  SUGGEST.forEach((s) => chips.append(el("button", { class: "pill", type: "button", text: s, onclick: () => ask(s) })));

  // Skills
  api("/v1/skills").then((d) => {
    const box = $("#skilllist");
    const routine = { ask: "Tell me when a token I follow moves", does: "A routine checks the feed every 30 minutes and messages you only when something on your list moved. It keeps running while you are away.", data: ["Trending pools", "Watchlist prices"], routine: true };
    box.replaceChildren(...[routine, ...d.skills].map((s) => el("div", { class: "skill" + (s.routine ? " routine" : "") }, [el("div", { class: "q", text: '"' + s.ask + '"' }), el("div", { class: "d", text: s.does }), el("div", { class: "s", text: s.data.join(" · ") })])));
  }).catch(() => $("#skilllist").replaceChildren(el("div", { class: "empty", text: "Skills did not load. Refresh to try again." })));

  // Stats: real counters only.
  api("/v1/stats").then((s) => {
    document.querySelectorAll("#statgrid [data-k]").forEach((b) => (b.textContent = Number(s[b.dataset.k] || 0).toLocaleString("en-US")));
    if (s.since) $("#statnote").textContent = "Counting since the first note, " + ago(s.since) + ".";
  }).catch(() => {
    document.querySelectorAll("#statgrid [data-k]").forEach((b) => (b.textContent = "0"));
  });

  if (window.RGLive) window.RGLive.on((tick) => {
    document.querySelectorAll('[data-px="'+tick.mint+'"]').forEach((n) => { n.textContent = window.RG.usd(tick.priceUsd); });
  });
  loadFeed();
})();
