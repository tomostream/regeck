(function () {
  const { $, el, api, pct, dir, usd, ago, credit, track } = window.RG;
  const C = window.REGECK;
  const root = $("#noteroot");
  const id = location.pathname.split("/").filter(Boolean).pop();
  const NS = "http://www.w3.org/2000/svg";

  function chart(candles, d) {
    const w = 800, h = 260, padY = 14;
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", `0 0 ${w} ${h}`);
    s.setAttribute("class", "chart");
    s.setAttribute("role", "img");
    s.setAttribute("aria-label", "Price over the last six hours");
    if (!candles || candles.length < 2) return s;
    const ys = candles.map((c) => c[1]);
    const lo = Math.min(...ys), hi = Math.max(...ys), span = hi - lo || 1;
    const x = (i) => (i / (candles.length - 1)) * w;
    const y = (v) => h - padY - ((v - lo) / span) * (h - padY * 2);
    const color = d === "up" ? "#14935a" : d === "down" ? "#d8482b" : "#E0A82E";
    for (let g = 0; g < 4; g++) {
      const l = document.createElementNS(NS, "line");
      const gy = padY + (g / 3) * (h - padY * 2);
      l.setAttribute("x1", "0"); l.setAttribute("x2", String(w)); l.setAttribute("y1", gy); l.setAttribute("y2", gy);
      l.setAttribute("stroke", "rgba(13,13,13,.08)");
      s.append(l);
    }
    const line = candles.map((c, i) => `${x(i).toFixed(1)} ${y(c[1]).toFixed(1)}`).join(" L");
    const area = document.createElementNS(NS, "path");
    area.setAttribute("d", `M0 ${h} L${line} L${w} ${h} Z`);
    area.setAttribute("fill", color);
    area.setAttribute("opacity", "0.08");
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", "M" + line);
    p.setAttribute("fill", "none");
    p.setAttribute("stroke", color);
    p.setAttribute("stroke-width", "2.5");
    p.setAttribute("stroke-linejoin", "round");
    s.append(area, p);
    const dot = document.createElementNS(NS, "circle");
    dot.setAttribute("cx", x(candles.length - 1)); dot.setAttribute("cy", y(ys[ys.length - 1])); dot.setAttribute("r", "4.5"); dot.setAttribute("fill", color);
    s.append(dot);
    s.dataset.lo = usd(lo); s.dataset.hi = usd(hi);
    return s;
  }

  function causeList(items, facts, cls) {
    const byId = Object.fromEntries(facts.map((f) => [f.id, f]));
    return el("ul", { class: "causes " + (cls || "") }, items.map((c) =>
      el("li", {}, [
        el("div", { class: "t", text: c.text }),
        el("div", {}, c.facts.map((fid) => byId[fid]).filter(Boolean).map((f) =>
          el("a", { class: "chip", href: f.url, target: "_blank", rel: "noopener", title: f.endpoint }, [el("span", { text: f.source + ":" }), el("b", { text: f.value })]))),
      ])));
  }

  function factTable(facts) {
    return el("table", { class: "facts" }, [el("tbody", {}, facts.map((f) =>
      el("tr", {}, [
        el("td", { text: f.label }),
        el("td", { class: "v", text: f.value.length > 40 ? "" : f.value }),
        el("td", { class: "s" }, [el("a", { href: f.url, target: "_blank", rel: "noopener", text: f.value.length > 40 ? f.value : f.source }), el("small", { text: f.endpoint })]),
      ])))]);
  }

  // ---- Buy in Grok Bot ----------------------------------------------------
  function buyPanel(n) {
    const cmd = `Buy 0.1 SOL of $${n.symbol}`;
    const qbox = el("div", { class: "qbox" }, [el("div", { text: "Checking Jupiter..." })]);
    const copy = el("button", { type: "button", text: "Copy", onclick: () => { navigator.clipboard?.writeText(cmd).then(() => { copy.textContent = "Copied"; setTimeout(() => (copy.textContent = "Copy"), 1500); }); } });
    api(`/v1/buy/quote?mint=${n.mint}&amount=0.1`).then((q) => {
      qbox.replaceChildren(
        el("div", {}, [el("span", { text: "Route" }), el("b", { text: (q.route || []).join(" > ") || "Jupiter" })]),
        el("div", {}, [el("span", { text: "Price impact" }), el("b", { text: q.priceImpactPct.toFixed(2) + "%" })]),
        el("div", {}, [el("span", { text: "Slippage limit" }), el("b", { text: (q.slippageBps / 100).toFixed(1) + "%" })]),
      );
    }).catch(() => qbox.replaceChildren());
    return el("div", { class: "panel" }, [
      el("h3", { text: `Buy $${n.symbol} in Grok Bot` }),
      el("p", { class: "sub", text: "Tell your Grok Bot what to buy. It quotes, asks you to confirm, then trades from your Regeck wallet and returns the Solscan link." }),
      el("div", { class: "cmd" }, [el("span", { text: cmd }), copy]),
      qbox,
      el("a", { class: "btn solid", href: C.grokBot, target: "_blank", rel: "noopener", text: "Add to Grok Bot" }),
    ]);
  }


  function ageLabel(ms) {
    if (!ms) return null;
    const h = Math.max(0, Math.round((Date.now() - ms) / 3600_000));
    if (h < 48) return h + " h";
    const d = Math.round(h / 24);
    return d + (d === 1 ? " day" : " days");
  }

  function tokenHeader(n, t) {
    const mint = (t && t.mint) || n.mint;
    const name = (t && t.name) || n.name;
    const symbol = (t && t.symbol) || n.symbol;
    const image = (t && t.image) || n.image;
    const copy = el("button", { type: "button", "aria-label": "Copy contract address", text: "Copy", onclick: () => {
      navigator.clipboard?.writeText(mint).then(() => { copy.textContent = "Copied"; setTimeout(() => (copy.textContent = "Copy"), 1500); });
    } });
    const socials = ((t && t.links) || []).map((l) => el("a", { href: l.url, target: "_blank", rel: "noopener", text: l.label }));
    const kpis = [];
    const add = (label, value, href) => {
      if (value == null || value === "") return;
      const val = href ? el("a", { href, target: "_blank", rel: "noopener", text: value }) : el("b", { text: value });
      kpis.push(el("div", {}, [el("span", { text: label }), val]));
    };
    if (t) {
      if (t.priceUsd != null) add("Price", usd(t.priceUsd));
      if (t.mcap != null) add("Market cap", usd(t.mcap));
      else if (t.fdv != null) add("FDV", usd(t.fdv));
      if (t.liquidity != null) add("Liquidity", usd(t.liquidity));
      if (t.vol24h != null) add("24h volume", usd(t.vol24h));
      if (t.pool && t.poolUrl) add(t.dex ? t.dex + " pool" : "Pool", t.pool.slice(0, 4) + "..." + t.pool.slice(-4), t.poolUrl);
      const poolAge = ageLabel(t.poolCreatedAt);
      const tokAge = ageLabel(t.tokenCreatedAt);
      if (tokAge && poolAge && Math.abs((t.tokenCreatedAt || 0) - (t.poolCreatedAt || 0)) > 3600_000) {
        add("Token age", tokAge);
        add("Pool age", poolAge);
      } else if (tokAge || poolAge) {
        add("Age", tokAge || poolAge);
      }
    }
    return el("div", { class: "tokbar" }, [
      el("div", { class: "tokid" }, [
        image ? el("img", { src: image, alt: "" }) : el("span", { class: "tokph", text: (symbol || "?").slice(0, 1) }),
        el("div", {}, [
          el("strong", { text: name }),
          el("em", { text: "$" + symbol }),
        ]),
      ]),
      el("div", { class: "ca" }, [
        el("code", { text: mint }),
        copy,
        el("a", { href: (t && t.solscan) || ("https://solscan.io/token/" + mint), target: "_blank", rel: "noopener", text: "Solscan" }),
      ]),
      socials.length ? el("div", { class: "socials" }, socials) : null,
      kpis.length ? el("div", { class: "kpis" }, kpis) : null,
    ]);
  }

  async function load() {
    try {
      const { note: n, token: t } = await api("/v1/notes/" + encodeURIComponent(id));
      const d = dir(n.ch1h);
      document.title = `${n.headline} · Regeck`;
      $("#crumb").textContent = "$" + n.symbol;
      const svg = chart(n.candles, d);
      const first = n.candles && n.candles[0];
      const bar = tokenHeader(n, t);
      const head = el("div", { class: "nhead" }, [
        el("div", {}, [
          el("div", { class: "ntok" }, [el("span", { text: `Note written ${ago(n.createdAt)}` })]),
          el("h1", { text: n.headline }),
        ]),
        el("div", { class: "nmove" }, [el("b", { class: d, text: pct(n.ch1h) }), el("span", { text: `1h · ${pct(n.ch24h)} 24h · ${usd((t && t.priceUsd) != null ? t.priceUsd : n.priceUsd)}` })]),
      ]);
      const main = el("div", {}, [
        el("div", { class: "chartbox" }, [svg, el("div", { class: "meta" }, [el("span", { text: first ? "Last 6 hours, 5 min candles" : "No chart data" }), el("span", { text: svg.dataset.lo ? `Low ${svg.dataset.lo} · High ${svg.dataset.hi}` : "" })]), credit()]),
        el("p", { class: "summary", text: n.summary }),
        el("h2", { class: "ntitle", text: "What the data shows" }),
        n.causes.length ? causeList(n.causes, n.facts) : el("p", { class: "sub", text: "No single driver stands out in the data. The figures below show where things stand." }),
        n.risks.length ? el("h2", { class: "ntitle", text: "Watch out for" }) : null,
        n.risks.length ? causeList(n.risks, n.facts, "risks") : null,
        el("h2", { class: "ntitle", text: "Every figure and its source" }),
        factTable(n.facts),
        el("div", { class: "feedfoot" }, [credit()]),
      ]);
      const side = el("aside", { class: "side" }, [buyPanel(n)]);
      const live = el("div", { class: "live" }, [el("i"), el("span", { text: "Price from last check" })]);
      head.querySelector(".nmove")?.append(live);
      if (window.RGLive) {
        window.RGLive.watch([n.mint]);
        window.RGLive.on((tick, st) => {
          if (tick.mint !== n.mint) return;
          const px = window.RG.usd(tick.priceUsd);
          const b = head.querySelector(".nmove span");
          if (b) {
            const bits = b.textContent.split(" · ");
            bits[bits.length - 1] = px;
            b.textContent = bits.join(" · ");
            b.classList.add("px", "flash");
            setTimeout(() => b.classList.remove("flash"), 400);
          }
          for (const row of bar.querySelectorAll(".kpis div")) {
            if (row.querySelector("span")?.textContent === "Price") {
              const v = row.querySelector("b");
              if (v) v.textContent = px;
            }
          }
          const lab = st.source === "ws" ? "Live via CoinGecko WebSocket" : "Live via CoinGecko API";
          live.className = "live on" + (st.source === "rest" ? " rest" : "");
          live.querySelector("span").textContent = lab;
        });
      }
      root.replaceChildren($(".crumbs"), bar, head, el("div", { class: "ngrid" }, [main, side]));
    } catch (e) {
      root.replaceChildren($(".crumbs"), el("h1", { text: "Note not found" }), el("p", { class: "summary", text: e.message }), el("a", { class: "btn", href: "/", text: "Back to Regeck" }));
    }
  }
  load();
})();
