// Solana wallets through the Wallet Standard. The wallet signs and sends; Regeck never sees a key.
(function () {
  const wallets = [];
  const subs = [];
  const api = Object.freeze({
    register(...ws) {
      for (const w of ws) if (w && !wallets.includes(w)) wallets.push(w);
      subs.forEach((f) => f());
      return () => {};
    },
  });
  window.addEventListener("wallet-standard:register-wallet", (e) => {
    try { e.detail(api); } catch (err) {}
  });
  try { window.dispatchEvent(new CustomEvent("wallet-standard:app-ready", { detail: api })); } catch (err) {}

  const usable = () => wallets.filter((w) => w.features && w.features["standard:connect"] && w.features["solana:signAndSendTransaction"] && (w.chains || []).some((c) => c.startsWith("solana:")));

  const ALPHA = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  function b58(bytes) {
    let n = 0n;
    for (const b of bytes) n = n * 256n + BigInt(b);
    let s = "";
    while (n > 0n) { s = ALPHA[Number(n % 58n)] + s; n /= 58n; }
    for (const b of bytes) { if (b === 0) s = "1" + s; else break; }
    return s;
  }

  let current = null;
  async function connect(w) {
    const r = await w.features["standard:connect"].connect();
    const acc = (r && r.accounts && r.accounts[0]) || (w.accounts && w.accounts[0]);
    if (!acc) throw new Error("The wallet did not share an address.");
    current = { wallet: w, account: acc };
    return current;
  }

  async function signAndSend(b64) {
    if (!current) throw new Error("Connect a wallet first.");
    const tx = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const chain = (current.wallet.chains || []).includes(window.REGECK.chain) ? window.REGECK.chain : (current.wallet.chains || []).find((c) => c.startsWith("solana:"));
    const out = await current.wallet.features["solana:signAndSendTransaction"].signAndSendTransaction({ account: current.account, transaction: tx, chain });
    const sig = Array.isArray(out) ? out[0].signature : out.signature;
    return b58(sig);
  }

  window.RGWallet = { list: usable, onChange: (f) => subs.push(f), connect, signAndSend, get current() { return current; } };
})();
