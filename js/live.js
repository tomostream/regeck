// Live prices: CoinGecko WebSocket through the Worker, with a REST poll if the socket drops.
// The CoinGecko key stays on the Worker.
(function () {
  const C = window.REGECK;
  const listeners = new Set();
  let wanted = [];
  let sock = null;
  let restTimer = 0;
  let status = { live: false, source: "rest" };

  const wsUrl = () => (C.api || location.origin).replace(/^http/, "ws") + "/v1/live";
  const restUrl = (mints) => (C.api || "") + "/v1/prices?mints=" + encodeURIComponent(mints.join(","));

  function emit(tick) {
    listeners.forEach((fn) => {
      try { fn(tick, status); } catch (e) {}
    });
  }
  function applySnap(prices, source) {
    status = { live: true, source: source || "rest" };
    if (!prices) return;
    for (const tick of Object.values(prices)) if (tick && tick.priceUsd) emit({ ...tick, source: status.source });
  }

  async function poll() {
    if (!wanted.length) return;
    try {
      const r = await fetch(restUrl(wanted));
      const d = await r.json();
      applySnap(d.prices, "rest");
    } catch (e) {}
  }

  function startRest() {
    if (restTimer) return;
    void poll();
    restTimer = setInterval(poll, 10000);
  }
  function stopRest() {
    if (restTimer) clearInterval(restTimer);
    restTimer = 0;
  }

  function open() {
    if (sock && (sock.readyState === 1 || sock.readyState === 0)) return;
    let ws;
    try { ws = new WebSocket(wsUrl()); } catch (e) { startRest(); return; }
    sock = ws;
    ws.addEventListener("open", () => {
      if (wanted.length) ws.send(JSON.stringify({ sub: wanted }));
    });
    ws.addEventListener("message", (ev) => {
      let d;
      try { d = JSON.parse(ev.data); } catch (e) { return; }
      if (d.type === "status") status = { live: !!d.live, source: d.source || "rest" };
      if (d.type === "snap") applySnap(d.prices, d.source);
      if (d.type === "tick" && d.mint) {
        status = { live: true, source: "ws" };
        emit(d);
      }
      if (d.type === "status" || d.type === "snap" || d.type === "tick") {
        if (status.source === "ws") stopRest();
      }
    });
    ws.addEventListener("close", () => { if (sock === ws) sock = null; startRest(); });
    ws.addEventListener("error", () => { try { ws.close(); } catch (e) {} startRest(); });
  }

  function watch(mints) {
    wanted = [...new Set((mints || []).filter(Boolean))];
    open();
    if (sock && sock.readyState === 1) sock.send(JSON.stringify({ sub: wanted }));
    else startRest();
  }

  window.RGLive = {
    watch,
    on: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    get status() { return status; },
  };
})();
