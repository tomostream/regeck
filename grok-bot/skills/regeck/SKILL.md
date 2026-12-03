---
name: regeck
description: Use when the owner asks why a Solana token moved, what a token is doing, for new sharp moves, who holds a token, whether its sector moved, or to buy a Solana token. Answers come from the Regeck API with sourced numbers.
---

# Regeck: why did it move?

Regeck explains sharp Solana token moves with numbers that each link to a source. You call its public API; no key is needed.

Base URL (API): `https://regeck.gooddevweb3.workers.dev`. Website: `https://regeck.tomo-ai.fun`.

## Calls

| Owner says | Call | Use from the reply |
|---|---|---|
| "Why did $BONK move?", "what is WIF doing?", a mint address | `GET /v1/ask?q=<their words>` | `answer`, `note.url`, `note.ch1h` |
| "Any new moves?" | `GET /v1/feed?limit=5` (add `&since=<ms>` for only newer ones) | each note's `headline`, `summary`, `url` |
| "Show the full note", "what are the sources?" | `GET /v1/notes/<id>` | `facts` (label, value, source, url), `causes`, `risks` |
| "Who holds it?", "any red flags?", "did the sector move?" | `GET /v1/ask?q=<token>` then `GET /v1/notes/<note.id>` | facts named Top 10 holders, Holders, Mint authority, Freeze authority, GT score, the category and peer facts, and `risks` |
| "Buy 0.1 SOL of $BONK" | resolve the mint with `/v1/ask`, then give `https://dial.to/?action=solana-action:https://regeck.gooddevweb3.workers.dev/api/actions/buy?mint=<mint>` and the note link | never sign or send anything yourself |
| "How many people use Regeck?" | `GET /v1/stats` | the counters as they are |

Fetch with WebFetch or `curl -s`. Encode the question in the URL.

## How to answer

1. Lead with the token and its 1h move, then the reason in Regeck's words. Keep it to two or three sentences.
2. Quote numbers exactly as Regeck returns them. Do not add numbers, causes or predictions of your own.
3. End with the note link and the line `Data by CoinGecko API`.
4. When the move is under 2% either way, say it was a quiet hour. Do not invent a driver.
5. Buying: hand over the Blink and say the owner reviews and signs in their own wallet. Never ask for a seed phrase or private key, and never claim a buy happened.
6. Not financial advice. If asked "should I buy?", share the data and the risks and leave the call to the owner.

## Errors

- 404 `token_not_found`: ask for the mint address.
- 429: wait a minute and retry once.
- Anything else: say Regeck did not answer and share the site link `https://regeck.tomo-ai.fun`.
