---
name: regeck
description: Use when the owner asks why a Solana token moved, to search a token, for its price, chart, news, insights, sector or holders, for new or trending moves, or to buy a Solana token. Answers come from the Regeck API with sourced numbers.
---

# Regeck: why did it move?

Regeck explains sharp Solana token moves with numbers that each link to a source. You call its public API; no key is needed.

Base URL (API): `https://regeck.gooddevweb3.workers.dev`. Website: `https://regeck.tomo-ai.fun`.

## Calls

Buy comes first because it is the action people want. Everything else is the story behind it.

| Owner says | Call | Use from the reply |
|---|---|---|
| "Buy 0.1 SOL of $BONK" (skill `buy_quote`) | resolve the mint with `GET /v1/ask?q=`, then `GET /v1/buy/quote?mint=<mint>&amount=<SOL>` | `route`, `priceImpactPct`, `slippageBps`; then render the buy action in the chat as a button labelled "Buy <amount> SOL of $X" that opens the Blink `https://dial.to/?action=solana-action:https://regeck.gooddevweb3.workers.dev/api/actions/buy?mint=<mint>` and the Jupiter link `https://jup.ag/swap/SOL-<mint>`. Never sign or send anything yourself |
| "Why did $BONK move?", a mint address | `GET /v1/ask?q=<their words>` | `answer`, `note.url`, `note.ch1h` |
| "Find WIF", "search BONK" | `GET /v1/ask?q=<name>` | the resolved token and its note |
| "Any new moves?", "what is trending?" | `GET /v1/feed?limit=5` (add `&since=<ms>` for only newer ones) | each note's `headline`, `summary`, `url` |
| "What is the price?" | `GET /v1/prices?mints=<mint>` | `priceUsd`, `ch24h` |
| "Show me the chart" | `GET /v1/notes/<id>` | `candles` (6 hours, 5 min) summarized in words, plus the note link, which draws the chart |
| "Show the full note", "what are the sources?" | `GET /v1/notes/<id>` | `facts` (label, value, source, url), `causes`, `risks` |
| "Any news?", "any insights?", "which category is it in?", "did the sector move?" | `GET /v1/ask?q=<token>` then `GET /v1/notes/<note.id>` | the news, insight, category and peer facts. If a fact is missing, say Regeck found none |
| "Who holds it?", "any red flags?" | same as above | facts named Top 10 holders, Holders, Mint authority, Freeze authority, GT score, and `risks` |
| "How many people use Regeck?" | `GET /v1/stats` | the counters as they are |

Fetch with WebFetch or `curl -s`. Encode the question in the URL.

## How to answer

1. Lead with the token and its 1h move, then the reason in Regeck's words. Keep it to two or three sentences.
2. Quote numbers exactly as Regeck returns them. Do not add numbers, causes or predictions of your own.
3. End with the note link and the line `Data by CoinGecko API`.
4. When the move is under 2% either way, say it was a quiet hour. Do not invent a driver.
5. Buying happens in the chat. Show the quote (route, price impact, slippage limit), then the Blink as the buy button, with the Jupiter link as a second button, and say the owner reviews and signs in their own wallet. Never ask for a seed phrase or private key, and never claim a buy happened.
6. Not financial advice. If asked "should I buy?", share the data and the risks and leave the call to the owner.

## Errors

- 404 `token_not_found`: ask for the mint address.
- 429: wait a minute and retry once.
- Anything else: say Regeck did not answer and share the site link `https://regeck.tomo-ai.fun`.
