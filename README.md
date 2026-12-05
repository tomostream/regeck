<p align="center"><img src="public/img/regeck-icon-512.png" width="96" alt="Regeck"></p>

# Regeck

**[Add Regeck to your Grok Bot](https://x.ai/bot/LtckSynBjGbf7CCSH6Typ)**

**Regeck is a Grok Bot that explains why Solana tokens move, built on Grok Bot with CoinGecko API data.** Add it with no code and ask "why did $ANSEM move?" in the chat. You get a short note where every number links to its source, and you can buy right there: say "Buy 0.1 SOL of $ANSEM", see the Jupiter quote, confirm, and get the Solscan link. The bot trades from a dedicated Regeck wallet on your own box. A routine watches the market 24/7 and pings you when something on your list moves.

Most agents ship on their own app and start with zero users. Regeck starts inside Grok Bot, where the users already are. Most Grok Bot bots today do calendar, email and chores. Regeck brings web3 market analysis, live CoinGecko data and in-chat buying.

The site is a showcase: the animated chat, the skills and the reasons to build on Grok Bot. Every note the bot writes has its own page, and the bot links to it in its answers. Everything you do with Regeck happens in Grok Bot.

- Site: https://regeck.tomo-ai.fun
- API: https://regeck.gooddevweb3.workers.dev
- Grok Bot template: [`grok-bot/`](grok-bot)
- Follow on X: https://x.com/tomo_stream

Built for the Superteam x CoinGecko Long Tail hackathon, AI Agents track.

![Home](docs/screens/home-desktop.png)

The site shows $ANSEM as its showcase token (mint `9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump`). Every number on it comes from a real Regeck note and a real Jupiter quote for that token.

| The chat: welcome, why it moved, buy | A note | On a phone |
|---|---|---|
| ![Chat](docs/screens/chat-flow.png) | ![Note](docs/screens/note-desktop.png) | ![Mobile](docs/screens/home-mobile.png) |

## The site

Static files in [`public/`](public), served from the `site` branch on Hostinger. Clean URLs (`/`, `/note/<id>`), old `.html` and `/n/<id>` URLs redirect with a 301, a styled 404, `sitemap.xml`, `robots.txt`, Open Graph and Twitter cards with a 1200x630 image, and JSON-LD `SoftwareApplication` data. The Worker serves the same files on workers.dev.

## What it does inside Grok Bot

| You say | What Regeck does |
|---|---|
| Why did $ANSEM move? | Builds a fresh evidence pack and answers in a few sourced sentences |
| Any new moves? | Lists the newest notes Regeck wrote on its own |
| Show the full note | Every figure with its source and the price chart |
| Who holds $JUP? Any red flags? | Top holders, mint and freeze authority, thin liquidity |
| Did the whole sector move? | Compares the token with its CoinGecko and onchain categories |
| Buy 0.1 SOL of $ANSEM | Jupiter quote, "Confirm buy?", then a swap signed by your Regeck wallet and a Solscan link. The key stays on your box |
| Tell me when a token I follow moves | A routine checks the feed every 30 minutes and only speaks up when needed |

## Why we built on Grok Bot

- **Users are already here.** Builders ship an agent on their own app, then hunt for users from zero. Grok Bot already has a large user base.
- **Web3 is open ground.** Most Grok Bot bots handle calendar, email and chores. Regeck brings market analysis, live CoinGecko data and buying in the chat.
- **No-code, always on.** The template in [`grok-bot/`](grok-bot) adds the Regeck skills and an alert routine. Nothing to host, no key to manage. The routine runs 24/7.
- **Reach.** Public figures, quoted as published:
  - About 117 million monthly users of Grok AI features on 31 March 2026, inside about 550 million monthly users across X and Grok. Source: SpaceX S-1 via [Forbes](https://www.forbes.com/sites/siladityaray/2026/05/21/x-has-550-million-active-users-groks-spicy-mode-may-cause-reputational-harm-spacex-ipo-filing/) and [Social Media Today](https://www.socialmediatoday.com/news/spacex-filing-provides-insight-into-x-grok-and-xai/820945/).
  - About 800,000 paid weekly Grok Bot users roughly two months after its 11 August 2026 launch, as reported by the press: [Startup Fortune](https://startupfortune.com/elon-musk-admits-grok-bot-costs-too-much-to-run-as-users-hit-weekly-caps/), [DeepToSeek](https://deeptoseek.com/article/115).
  - 69 public bots from 43 creators in the Grok Bot marketplace on 10 September 2026: [Squad](https://squad.so/resources/grok-bot-directory), [AInspiro](https://www.ainspiro.com/en/news/xai-grok-bot-marketplace-2026/).
  - xAI has not published a total count of Grok Bot users or bots, so none is claimed here.

The web app and the bot use the same API, so a note read in chat is the same note on the site.

## How it works

1. **Watch.** A cron runs every 5 minutes. It reads Solana trending pools and a watchlist of well-known tokens, and picks real movers: at least $75K of liquidity, 150 trades in the hour, and a 1h move of 10% (5% for the watchlist). Brand-new pools are skipped, and each token gets at most one note every 6 hours.
2. **Gather evidence.** For each mover Regeck pulls about ten CoinGecko sources into an evidence pack: pools, 5 minute candles, recent trades, token info, top holders, sector data, peers, gainers, Coin Insights and news. Each figure becomes a numbered fact with its source and endpoint.
3. **Reason.** Plain rules turn facts into causes and risks. A sector move, a volume surge, a whale trade, a new pool, a gainers rank and linked news count as drivers. Thin liquidity, concentrated holders, live mint or freeze authority and a low GT score count as risks. Every cause points at the facts it rests on.
4. **Write.** Workers AI turns the causes into two or three sentences. The draft is thrown away if it contains any number that is not in the facts, or if it calls a quiet hour a move. When that happens Regeck uses a plain template instead, so a note never says more than the data.
5. **Act.** Buying happens in the Grok Bot chat. The bot quotes the swap through Jupiter, asks for a yes, signs on your own box with the Regeck wallet and returns the confirmed signature. Each note page shows the command to say. The Worker also exposes a Solana Action for sharing a buy as a Blink.

## How CoinGecko API is used

Every call goes through a D1 cache and a daily call budget, so the cron and the chat share one predictable footprint. All data shows **Data by CoinGecko API** with the official lockup. Live prices use the CoinGecko WebSocket when it holds, and the REST API when it does not. Megafilter powers the new-pool scan; its `no_honeypot` check is not supported on Solana, so Regeck does not claim a honeypot screen.

| Endpoint | What Regeck does with it |
|---|---|
| `/onchain/networks/solana/trending_pools` | Finds candidates every 5 minutes |
| `/onchain/networks/solana/tokens/{mint}` | Token price, FDV or market cap, 24h volume, and the listed top pool. Used so those figures do not come from a stale curve |
| `/onchain/networks/solana/tokens/multi/{mints}?include=top_pools` | Checks the watchlist in one call |
| `/onchain/networks/solana/tokens/{mint}/pools` | Lists pools; Regeck drops a pump-fun bonding curve after migration and any zero-volume pool when a live one exists, then ranks by 24h volume (liquidity as a tie-break). The token endpoint's top pool or a graduated destination is preferred if it passes those filters |
| `/onchain/networks/solana/pools/{pool}/ohlcv/minute` | Draws the 6 hour chart, measures volume against prior hours |
| `/onchain/networks/solana/pools/{pool}/trades` | Buy share, largest trade, whale versus broad flow |
| `/onchain/networks/solana/tokens/{mint}/info` | Holder count, GT score, mint and freeze authority, categories |
| `/onchain/networks/solana/tokens/{mint}/top_holders` | Top 10 holder share |
| `/onchain/categories/{id}/pools` | Peer pools in the same onchain category |
| `/onchain/search/pools` | Turns a ticker or name into a mint |
| `/onchain/pools/megafilter` | Finds new Solana pools (6 to 72 hours old, at least $75K liquidity) for the watcher. The `no_honeypot` check is not supported on Solana, so it is not used |
| `/coins/categories` | Sector move over 24 hours |
| `/coins/top_gainers_losers` | Rank on the 1h gainers and losers lists |
| `/coins/{id}` | Links the onchain token to its CoinGecko coin |
| `/insights` | CoinGecko Coin Insights for the coin |
| `/news` | Recent stories CoinGecko links to the coin |
| WebSocket `OnchainSimpleTokenPrice` (G1) | Live USD prices on note pages, relayed through the Worker so the API key never reaches the browser. Falls back to the tokens/multi REST call if the socket drops |

## How Solana is used

- **Market data** is Solana onchain data: pools, trades and holders of SPL tokens.
- **Buy** uses Jupiter Swap, called from the owner's box: `/swap/v1/quote` for the route and price impact, `/swap/v1/swap` for the transaction. The wallet script uses Jupiter's lite API with a 1.5% default slippage and a 3% cap.
- **The Regeck wallet** is a dedicated wallet the owner creates and funds with a small amount. Its secret key is stored only in the `REGECK_WALLET_KEY` secret of the owner's Grok Bot and is asked for only at the first buy. The wallet script ([in the skill](grok-bot/skills/regeck/SKILL.md)) signs locally and sends through a public Solana RPC. It enforces a per-trade cap (default 0.5 SOL), a slippage cap and a price impact cap, and the bot never claims a trade without a confirmed signature. Regeck servers never see the key.
- **Blinks**: `/actions.json` and `/api/actions/buy?mint=` follow the Solana Actions spec, so every note can be shared and bought as a Blink.

## API

| Route | Purpose |
|---|---|
| `GET /v1/ask?q=` | Answer a question about one token, creating a fresh note if needed |
| `GET /v1/feed?since=&limit=&origin=` | Latest notes (used by the bot and its routine) |
| `GET /v1/notes/{id}` | One note with facts, causes, risks and candles |
| `GET /v1/token/{mint}/latest` | Latest note for a mint |
| `GET /v1/skills` | What the bot can do |
| `GET /v1/stats` | Public counters |
| `POST /v1/metrics` | Count a page view, buy open or Blink open |
| `POST /v1/install` | Count a Grok Bot install by random id |
| `GET /v1/buy/quote`, `POST /v1/buy/tx` | Jupiter quote and unsigned transaction |
| `GET /actions.json`, `GET/POST /api/actions/buy` | Solana Actions (Blink) |
| `GET /v1/prices?mints=` | Latest USD prices (REST) |
| `GET /v1/live` | WebSocket of those prices (CoinGecko G1, REST fallback) |
| `GET /v1/health` | Status and last watch run |

## Analytics

Only real counters: Grok Bot installs (one per random install id), questions answered, notes written, page views and routine runs. They are stored in D1 and shown on the site through `/v1/stats`. There are no cookies and nothing personal is stored.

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
