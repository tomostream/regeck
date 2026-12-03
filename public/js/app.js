(function () {
  const C = window.REGECK;
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, attrs = {}, kids = []) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null) continue;
      if (k === "text") n.textContent = v;
      else if (k === "class") n.className = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    }
    for (const k of [].concat(kids)) if (k != null) n.append(k);
    return n;
  };

  async function api(path, opts = {}) {
    const r = await fetch(C.api + path, {
      method: opts.body ? "POST" : "GET",
      headers: opts.body ? { "content-type": "application/json" } : undefined,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.message || "Something went wrong. Try again in a minute.");
    return d;
  }

  const pct = (v) => (v >= 0 ? "+" : "") + Number(v).toFixed(1) + "%";
  const dir = (v) => (v >= 2 ? "up" : v <= -2 ? "down" : "flat");
  function usd(v) {
    if (v == null || !isFinite(v)) return "n/a";
    const a = Math.abs(v);
    if (a >= 1e9) return "$" + (v / 1e9).toFixed(2) + "B";
    if (a >= 1e6) return "$" + (v / 1e6).toFixed(2) + "M";
    if (a >= 1e3) return "$" + (v / 1e3).toFixed(1) + "K";
    if (a >= 1) return "$" + v.toFixed(2);
    if (a >= 0.01) return "$" + v.toFixed(4);
    return "$" + v.toFixed(Math.min(12, Math.max(4, -Math.floor(Math.log10(a)) + 3)));
  }
  function ago(ms) {
    const m = Math.max(0, Math.round((Date.now() - ms) / 60000));
    if (m < 1) return "just now";
    if (m < 60) return m + " min ago";
    const h = Math.round(m / 60);
    return h < 48 ? h + " h ago" : Math.round(h / 24) + " days ago";
  }

  const NS = "http://www.w3.org/2000/svg";
  function spark(values, cls, w = 150, h = 44) {
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", `0 0 ${w} ${h}`);
    s.setAttribute("class", "spark");
    s.setAttribute("aria-hidden", "true");
    if (!values || values.length < 2) return s;
    const lo = Math.min(...values), hi = Math.max(...values), span = hi - lo || 1;
    const pts = values.map((v, i) => [(i / (values.length - 1)) * (w - 4) + 2, h - 3 - ((v - lo) / span) * (h - 6)]);
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", "M" + pts.map((q) => q[0].toFixed(1) + " " + q[1].toFixed(1)).join(" L"));
    p.setAttribute("fill", "none");
    p.setAttribute("stroke", cls === "up" ? "#14935a" : cls === "down" ? "#d8482b" : "#E0A82E");
    p.setAttribute("stroke-width", "2");
    p.setAttribute("stroke-linejoin", "round");
    p.setAttribute("stroke-linecap", "round");
    s.append(p);
    return s;
  }

  function credit() {
    return el("div", { class: "credit" }, [
      el("span", { text: "Data by CoinGecko API" }),
      el("a", { href: C.coingecko, target: "_blank", rel: "noopener", "aria-label": "CoinGecko API" }, [el("img", { src: "/img/coingecko-api.svg", alt: "CoinGecko API", width: "120", height: "22" })]),
    ]);
  }

  function track(event) {
    try {
      const k = "rg:" + event + ":" + location.pathname;
      if (event === "page_view" && sessionStorage.getItem(k)) return;
      sessionStorage.setItem(k, "1");
    } catch (e) {}
    fetch(C.api + "/v1/metrics", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event }), keepalive: true }).catch(() => {});
  }

  function noteRow(n) {
    const d = dir(n.ch1h);
    const tok = el("div", { class: "tok" }, [n.image ? el("img", { src: n.image, alt: "", loading: "lazy", width: "28", height: "28" }) : null, el("div", {}, [el("span", { text: "$" + n.symbol }), el("span", { class: "px", "data-px": n.mint, text: n.priceUsd != null ? window.RG.usd(n.priceUsd) : "" })])]);
    return el("a", { class: "row", href: n.url }, [
      tok,
      el("div", {}, [el("h3", { text: n.headline }), el("p", { class: "sum", text: n.summary })]),
      el("div", { class: "sparkc" }, [spark(n.spark, d)]),
      el("div", {}, [el("div", { class: "pct " + d, text: pct(n.ch1h) }), el("div", { class: "when", text: ago(n.createdAt) })]),
    ]);
  }

  window.RG = { $, el, api, pct, dir, usd, ago, spark, credit, track, noteRow };
  document.addEventListener("DOMContentLoaded", () => {
    track("page_view");
    const y = document.getElementById("year");
    if (y) y.textContent = String(new Date().getFullYear());
  });
})();
