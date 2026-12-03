<p align="center"><img src="public/img/regeck-icon-512.png" width="96" alt="Regeck"></p>

# Regeck

**Why did it move?** Regeck watches Solana tokens around the clock. When one moves hard, it writes a short note on why, and every number in the note links to the data behind it. You can ask it about any token, read the sources, and buy from the note through Jupiter with your own wallet.

It runs two ways: as a web app, and as a Grok Bot template you can add with no code.

Live preview: https://regeck.gooddevweb3.workers.dev

Built for the Superteam x CoinGecko Long Tail hackathon, AI Agents track.

![Home](docs/screens/home-hero.png)

| A note | On a phone |
|---|---|
| ![Note](docs/screens/note-desktop.png) | ![Mobile](docs/screens/home-mobile.png) |

## How it works

1. **Watch.** A cron runs every 5 minutes. It reads Solana trending pools and a watchlist of well-known tokens, and picks real movers: at least $75K of liquidity, 150 trades in the hour, and a 1h move of 10% (5% for the watchlist). Brand-new pools are skipped, and each token gets at most one note every 6 hours.
2. **Gather evidence.** For each mover Regeck pulls about ten CoinGecko sources into an evidence pack: pools, 5 minute candles, recent trades, token info, top holders, sector data, peers, gainers, Coin Insights and news. Each figure becomes a numbered fact with its source and endpoint.
3. **Reason.** Plain rules turn facts into causes and risks. A sector move, a volume surge, a whale trade, a new pool, a gainers rank and linked news count as drivers. Thin liquidity, concentrated holders, live mint or freeze authority and a low GT score count as risks. Every cause points at the facts it rests on.
4. **Write.** Workers AI turns the causes into two or three sentences. The draft is thrown away if it contains any number that is not in the facts, or if it calls a quiet hour a move. When that happens Regeck uses a plain template instead, so a note never says more than the data.
5. **Act.** Each note has a Buy panel. Jupiter quotes the swap, the Worker builds the transaction, and your wallet signs it. The same buy is available as a Solana Action, so it opens as a Blink anywhere Blinks work.

## How CoinGecko API is used

Every call goes through a D1 cache and a daily call budget, so the cron and the chat share one predictable footprint. All data shows **Data by CoinGecko API** with the official lockup.

| Endpoint | What Regeck does with it |
|---|---|
| `/onchain/networks/solana/trending_pools` | Finds candidates every 5 minutes |
| `/onchain/networks/solana/tokens/multi/{mints}?include=top_pools` | Checks the watchlist in one call |
| `/onchain/networks/solana/tokens/{mint}/pools` | Picks the deepest pool, spots new pools |
| `/onchain/networks/solana/pools/{pool}/ohlcv/minute` | Draws the 6 hour chart, measures volume against prior hours |
| `/onchain/networks/solana/pools/{pool}/trades` | Buy share, largest trade, whale versus broad flow |
| `/onchain/networks/solana/tokens/{mint}/info` | Holder count, GT score, mint and freeze authority, categories |
| `/onchain/networks/solana/tokens/{mint}/top_holders` | Top 10 holder share |
| `/onchain/categories/{id}/pools` | Peer pools in the same onchain category |
| `/onchain/search/pools` | Turns a ticker or name into a mint |
| `/coins/categories` | Sector move over 24 hours |
| `/coins/top_gainers_losers` | Rank on the 1h gainers and losers lists |
| `/coins/{id}` | Links the onchain token to its CoinGecko coin |
| `/insights` | CoinGecko Coin Insights for the coin |
| `/news` | Recent stories CoinGecko links to the coin |

## How Solana is used

- **Market data** is Solana onchain data: pools, trades and holders of SPL tokens.
- **Buy** uses Jupiter Swap: `/swap/v1/quote` for the route and price impact, `/swap/v1/swap` for the transaction. Slippage is capped at 1.5% and a single buy at 50 SOL.
- **Wallets** connect through the Wallet Standard (Phantom, Solflare, Backpack and others), using `solana:signAndSendTransaction`. The site ships no wallet SDK and never sees a key.
- **Blinks**: `/actions.json` and `/api/actions/buy?mint=` follow the Solana Actions spec, so every note can be shared and bought as a Blink.

## Why Grok Bot

- **No-code install.** The template in [`grok-bot/`](grok-bot) adds the Regeck skill and an alert routine. Nothing to host, no key to manage.
- **Reach.** Grok Bot sits next to Grok and X, where people already argue about why a token moved. A sourced answer is one message away.
- **24/7.** The routine checks the feed on a schedule and only speaks up when something new on your watchlist moved.

The web app and the bot use the same API, so a note read in chat is the same note on the site.

## API

| Route | Purpose |
|---|---|
| `GET /v1/ask?q=` | Answer a question about one token, creating a fresh note if needed |
| `GET /v1/feed?since=&limit=&origin=` | Latest notes |
| `GET /v1/notes/{id}` | One note with facts, causes, risks and candles |
| `GET /v1/token/{mint}/latest` | Latest note for a mint |
| `GET /v1/skills` | What the bot can do |
| `GET /v1/stats` | Public counters |
| `POST /v1/metrics` | Count a page view, buy open or Blink open |
| `POST /v1/install` | Count a Grok Bot install by random id |
| `GET /v1/buy/quote`, `POST /v1/buy/tx` | Jupiter quote and unsigned transaction |
| `GET /actions.json`, `GET/POST /api/actions/buy` | Solana Actions (Blink) |
| `GET /v1/health` | Status and last watch run |

## Analytics

Only real counters: Grok Bot installs (one per random install id), questions answered, notes written, page views, buy panels opened, Blinks opened and routine runs. They are stored in D1 and shown on the site through `/v1/stats`. There are no cookies and nothing personal is stored.

## Run it yourself

You need a Cloudflare account and a CoinGecko API key.

```bash
cd worker
npm install
npx wrangler d1 create regeck            # put the id in wrangler.jsonc
npx wrangler d1 migrations apply regeck --remote
npx wrangler secret put COINGECKO_API_KEY
npx wrangler deploy
```

For local dev, copy `.env.example` to `worker/.dev.vars`, fill in your key and run `npx wrangler dev`. Keep `.dev.vars` out of git.

## Stack

Cloudflare Workers (Hono), D1, Workers AI, Workers static assets and Cron Triggers. Plain HTML, CSS and JS on the front, no framework.

## What was built for the hackathon

Everything in this repo was written from 3 December 2026. The palette and fonts come from tomo-ai.fun, and the cache, budget and counter patterns follow an earlier Worker by the same author. No code was copied from other projects.

## License

MIT. Market data by CoinGecko API, used under its terms. Regeck is not affiliated with CoinGecko.
