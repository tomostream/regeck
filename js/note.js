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
    const color = d === "up" ? "#62d49a" : d === "down" ? "#ef7a5a" : "#E0A82E";
    for (let g = 0; g < 4; g++) {
      const l = document.createElementNS(NS, "line");
      const gy = padY + (g / 3) * (h - padY * 2);
      l.setAttribute("x1", "0"); l.setAttribute("x2", String(w)); l.setAttribute("y1", gy); l.setAttribute("y2", gy);
      l.setAttribute("stroke", "rgba(244,238,227,.07)");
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

  // ---- Buy panel ----------------------------------------------------------
  function buyPanel(n) {
    let amount = "0.1";
    const status = el("div", { class: "status" });
    const qbox = el("div", { class: "qbox", text: "Pick an amount to see the route." });
    const custom = el("input", { inputmode: "decimal", placeholder: "Other", "aria-label": "Custom SOL amount" });
    const pills = ["0.05", "0.1", "0.5"].map((a) => el("button", { class: "pill" + (a === amount ? " on" : ""), type: "button", text: a + " SOL", onclick: () => pick(a) }));
    const wl = el("div", { class: "wl" });
    const buyBtn = el("button", { class: "btn", type: "button", text: "Connect wallet to buy" });
    const blinkUrl = `${C.api || location.origin}/api/actions/buy?mint=${n.mint}`;
    const blink = el("a", { class: "btn ghost sm", href: "https://dial.to/?action=" + encodeURIComponent("solana-action:" + blinkUrl), target: "_blank", rel: "noopener", text: "Open as Blink", onclick: () => track("blink_opened") });
    const phantom = el("a", { class: "btn ghost sm", href: "https://phantom.app/ul/browse/" + encodeURIComponent(location.href) + "?ref=" + encodeURIComponent(location.origin), text: "Open in Phantom" });

    let qt = 0;
    async function pick(a) {
      amount = a;
      pills.forEach((p) => p.classList.toggle("on", p.textContent === a + " SOL"));
      const my = ++qt;
      qbox.textContent = "Checking Jupiter...";
      try {
        const q = await api(`/v1/buy/quote?mint=${n.mint}&amount=${encodeURIComponent(a)}`);
        if (my !== qt) return;
        qbox.replaceChildren(
          el("div", {}, ["You pay ", el("b", { text: a + " SOL" })]),
          el("div", {}, ["Route ", el("b", { text: (q.route || []).join(" > ") || "Jupiter" }), " · impact ", el("b", { text: q.priceImpactPct.toFixed(2) + "%" })]),
          el("div", {}, ["Slippage limit ", el("b", { text: (q.slippageBps / 100).toFixed(1) + "%" })]),
        );
      } catch (e) {
        if (my === qt) qbox.textContent = e.message;
      }
    }
    custom.addEventListener("change", () => custom.value && pick(custom.value.trim()));

    function drawWallets() {
      const list = window.RGWallet.list();
      wl.replaceChildren(...list.map((w) => el("button", { type: "button", onclick: () => connectWith(w) }, [w.icon ? el("img", { src: w.icon, alt: "" }) : null, el("span", { text: w.name })])));
      if (!list.length) wl.replaceChildren(el("p", { class: "sub", text: "No Solana wallet found in this browser. Install Phantom, Solflare or Backpack, or open the Blink." }));
    }
    async function connectWith(w) {
      status.className = "status";
      status.textContent = "Check the wallet popup.";
      try {
        const c = await window.RGWallet.connect(w);
        wl.replaceChildren(el("div", { class: "chipw", text: w.name + " · " + c.account.address.slice(0, 4) + "..." + c.account.address.slice(-4) }));
        buyBtn.textContent = `Buy $${n.symbol}`;
        status.textContent = "";
      } catch (e) {
        status.className = "status err";
        status.textContent = /reject|denied|cancel/i.test(e.message) ? "You declined in the wallet. Nothing was sent." : e.message;
      }
    }
    buyBtn.addEventListener("click", async () => {
      track("buy_opened");
      const cur = window.RGWallet.current;
      if (!cur) { drawWallets(); return; }
      buyBtn.disabled = true;
      status.className = "status";
      status.textContent = "Building the swap with Jupiter...";
      try {
        const tx = await api("/v1/buy/tx", { body: { mint: n.mint, amount, account: cur.account.address } });
        status.textContent = "Review and approve in your wallet.";
        const sig = await window.RGWallet.signAndSend(tx.transaction);
        status.replaceChildren(el("span", { text: "Sent. " }), el("a", { href: C.explorer + sig, target: "_blank", rel: "noopener", text: "View on Solscan" }));
      } catch (e) {
        status.className = "status err";
        status.textContent = /reject|denied|cancel/i.test(e.message) ? "You declined in the wallet. Nothing was sent." : e.message;
      } finally {
        buyBtn.disabled = false;
      }
    });
    window.RGWallet.onChange(() => { if (!window.RGWallet.current && wl.childElementCount) drawWallets(); });
    pick(amount);

    return el("div", { class: "panel" }, [
      el("h3", { text: `Buy $${n.symbol}` }),
      el("p", { class: "sub", text: "Swap SOL through Jupiter. You review and sign in your own wallet." }),
      el("div", { class: "amts" }, [...pills, custom]),
      qbox,
      buyBtn,
      wl,
      el("div", { class: "row2" }, [blink, phantom]),
      status,
    ]);
  }

  function askPanel(n) {
    const out = el("div", { class: "status" });
    const f = el("form", { class: "askform", autocomplete: "off" }, [el("input", { name: "q", placeholder: `Ask about another token`, "aria-label": "Ask Regeck", maxlength: "200" }), el("button", { class: "btn sm", type: "submit", text: "Ask" })]);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const q = f.q.value.trim();
      if (!q) return;
      out.className = "status";
      out.textContent = "Rechecking...";
      try {
        const d = await api("/v1/ask?q=" + encodeURIComponent(q));
        location.href = d.note.url;
      } catch (err) {
        out.className = "status err";
        out.textContent = err.message;
      }
    });
    return el("div", { class: "panel" }, [el("h3", { text: "Ask Regeck" }), f, out]);
  }

  async function load() {
    try {
      const { note: n } = await api("/v1/notes/" + encodeURIComponent(id));
      const d = dir(n.ch1h);
      document.title = `${n.headline} · Regeck`;
      $("#crumb").textContent = "$" + n.symbol;
      const svg = chart(n.candles, d);
      const first = n.candles && n.candles[0];
      const head = el("div", { class: "nhead" }, [
        el("div", {}, [
          el("div", { class: "ntok" }, [n.image ? el("img", { src: n.image, alt: "" }) : null, el("span", { text: `${n.name} · written ${ago(n.createdAt)}` })]),
          el("h1", { text: n.headline }),
        ]),
        el("div", { class: "nmove" }, [el("b", { class: d, text: pct(n.ch1h) }), el("span", { text: `1h · ${pct(n.ch24h)} 24h · ${usd(n.priceUsd)}` })]),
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
      const side = el("aside", { class: "side" }, [buyPanel(n), askPanel(n)]);
      const live = el("div", { class: "live" }, [el("i"), el("span", { text: "Price from last check" })]);
      head.querySelector(".nmove")?.append(live);
      if (window.RGLive) {
        window.RGLive.watch([n.mint]);
        window.RGLive.on((tick, st) => {
          if (tick.mint !== n.mint) return;
          const b = head.querySelector(".nmove span");
          if (b) {
            const bits = b.textContent.split(" · ");
            bits[bits.length - 1] = window.RG.usd(tick.priceUsd);
            b.textContent = bits.join(" · ");
            b.classList.add("px", "flash");
            setTimeout(() => b.classList.remove("flash"), 400);
          }
          const lab = st.source === "ws" ? "Live via CoinGecko WebSocket" : "Live via CoinGecko API";
          live.className = "live on" + (st.source === "rest" ? " rest" : "");
          live.querySelector("span").textContent = lab;
        });
      }
      root.replaceChildren($(".crumbs"), head, el("div", { class: "ngrid" }, [main, side]));
    } catch (e) {
      root.replaceChildren($(".crumbs"), el("h1", { text: "Note not found" }), el("p", { class: "summary", text: e.message }), el("a", { class: "btn", href: "/#feed", text: "Back to the feed" }));
    }
  }
  load();
})();
