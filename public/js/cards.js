// Bento cards and code panels. Everything shown comes from real notes on the Worker.
(function () {
  const { el, pct, dir, usd, ago } = window.RG;
  const demo = window.RGDemo;
  if (!demo) return;
  const NS = "http://www.w3.org/2000/svg";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s) => document.querySelector(s);
  const col = (d) => (d === "up" ? "#14935a" : d === "down" ? "#d8482b" : "#E0A82E");
  const fact = (n, ...ls) => { for (const l of ls) { const f = n.facts.find((x) => x.label.toLowerCase().startsWith(l)); if (f) return f; } return null; };
  const first = (t) => t.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/).slice(0, 2).join(" ");

  function chart(candles, color) {
    const w = 520, h = 150, pad = 8;
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", `0 0 ${w} ${h}`);
    s.setAttribute("preserveAspectRatio", "none");
    s.setAttribute("aria-hidden", "true");
    if (!candles || candles.length < 2) return s;
    const ys = candles.map((c) => c[1]);
    const lo = Math.min(...ys), hi = Math.max(...ys), sp = hi - lo || 1;
    const pts = ys.map((v, i) => [(i / (ys.length - 1)) * w, h - pad - ((v - lo) / sp) * (h - pad * 2)]);
    const d = "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L");
    const a = document.createElementNS(NS, "path");
    a.setAttribute("d", d + ` L${w} ${h} L0 ${h} Z`); a.setAttribute("fill", color); a.setAttribute("opacity", ".1");
    const l = document.createElementNS(NS, "path");
    l.setAttribute("d", d); l.setAttribute("fill", "none"); l.setAttribute("stroke", color); l.setAttribute("stroke-width", "2.5"); l.setAttribute("stroke-linejoin", "round"); l.setAttribute("vector-effect", "non-scaling-stroke");
    s.append(a, l);
    return s;
  }
  const bub = (kids, cls) => el("div", { class: "bub " + (cls || "") }, kids);
  const who = () => el("div", { class: "who" }, [el("img", { src: "/img/brands/grok-bot.svg", alt: "" }), "Regeck"]);
  const kv = (rows) => el("div", { class: "kv" }, rows.filter((r) => r[1] != null).flatMap(([k, v, c]) => [el("span", { text: k }), el("b", { class: c || "", text: v })]));

  demo.ready.then((data) => {
    const n = data.main;
    const d = dir(n.ch1h);

    // Why it moved
    $("#cwhy").replaceChildren(
      bub(["Why did $" + n.symbol + " move?"], "me"),
      bub([who(), el("div", { text: first(n.summary) }), kv([["Price, 1h", pct(n.ch1h), d], ["Volume vs prior hours", (fact(n, "volume vs") || {}).value], ["Buy share of volume", (fact(n, "buy share") || {}).value]])]),
    );

    // Live price
    const px = el("div", { class: "px-big", text: usd(n.priceUsd) });
    const pill = el("span", { class: "livepill" }, [el("i"), el("span", { text: "Price from last check" })]);
    $("#clive").replaceChildren(
      el("div", {}, [px, el("div", { class: "px-sub" }, [el("span", { class: d, text: pct(n.ch1h) + " 1h" }), el("span", { text: "$" + n.symbol }), pill])]),
      el("div", { class: "chartwrap" }, [chart(n.candles, col(d))]),
    );
    if (window.RGLive) {
      window.RGLive.watch([n.mint]);
      window.RGLive.on((t, st) => {
        if (t.mint !== n.mint) return;
        px.textContent = usd(t.priceUsd);
        pill.className = "livepill on" + (st.source === "rest" ? " rest" : "");
        pill.lastChild.textContent = st.source === "ws" ? "Live via CoinGecko WebSocket" : "Live via CoinGecko API";
      });
    }

    // Buy confirm
    const q = data.quote;
    const yes = el("span", { class: "pillb y", text: "Yes, buy" });
    const s1 = el("div", { class: "s1" }, [
      bub([who(), el("div", { text: "Buy 0.1 SOL of $" + n.symbol + "?" }), q ? kv([["Route", (q.route || []).join(" > ") || "Jupiter"], ["Price impact", q.impact.toFixed(2) + "%"], ["Slippage limit", (q.slip / 100).toFixed(1) + "%"]]) : null]),
      el("div", { class: "pills" }, [yes, el("span", { class: "pillb", text: "Cancel" })]),
    ]);
    const s2 = el("div", { class: "s2" }, [
      bub([who(), el("div", { class: "stat-line ok" }, [el("span", { class: "dot" }), el("span", { text: "Confirmed on Solana" })]), kv([["Spent", "0.1 SOL"], ["Signed by", "your Regeck wallet"]])]),
      el("div", { class: "pills" }, [el("span", { class: "pillb", text: "View tx on Solscan" })]),
    ]);
    const swap = el("div", { class: "swap" }, [s1, s2]);
    $("#cbuy").replaceChildren(swap);
    swap.style.minHeight = "232px";
    if (reduce) swap.classList.add("done");
    else (async function loop() {
      for (;;) {
        swap.classList.remove("done");
        await new Promise((r) => setTimeout(r, 2600));
        yes.classList.add("press");
        await new Promise((r) => setTimeout(r, 350));
        yes.classList.remove("press");
        swap.classList.add("done");
        await new Promise((r) => setTimeout(r, 3600));
      }
    })();

    // Alerts
    const alerts = (data.notes || []).slice(1, 4).map((x) => el("div", { class: "ping" }, [el("b", {}, [el("span", { text: "$" + x.symbol }), el("span", { class: dir(x.ch1h), text: pct(x.ch1h) })]), el("p", { text: first(x.summary) })]));
    const box = el("div", { class: "pings" }, alerts);
    $("#calert").replaceChildren(box);
    if (reduce) alerts.forEach((a) => a.classList.add("in"));
    else (async function loop() {
      for (;;) {
        alerts.forEach((a) => a.classList.remove("in"));
        for (const a of alerts) { await new Promise((r) => setTimeout(r, 900)); a.classList.add("in"); }
        await new Promise((r) => setTimeout(r, 5200));
      }
    })();

    // Data behind it: holders, authority, news, pools
    const want = ["top 10 holders", "holders", "mint authority", "freeze authority", "gt score", "top pool liq", "market cap", "buy share", "largest trade", "news"];
    const pool = [];
    for (const x of [n]) for (const l of want) { const f = fact(x, l); if (f && !pool.some((p) => p.label === f.label)) pool.push({ ...f, sym: x.symbol }); }
    const rows = pool.slice(0, 8);
    $("#chold").replaceChildren(el("div", { class: "bub" }, [kv(rows.map((f) => [f.label, f.value.length > 28 ? f.value.slice(0, 26) + "..." : f.value]))]), el("div", { class: "pills" }, [el("span", { class: "pillb", text: "Every figure links to its source" })]));
  });
})();
