# Regeck for Grok Bot

**[Add Regeck to your Grok Bot](https://x.ai/bot/LtckSynBjGbf7CCSH6Typ)**

Regeck is built on Grok Bot with CoinGecko API data. Add it to your Grok Bot and it can explain why any Solana token moved, with sourced numbers, and ping you when something on your watchlist moves hard. No code, no API key, no server.

## What is in here

- `skills/regeck/SKILL.md`: how the bot asks Regeck and answers, plus the buy flow and the full wallet script.
- `WELCOME.md`: the first message a new owner sees (also embedded in the getting-started skill).
- `skills/regeck-getting-started/SKILL.md`: the first chat with a new owner (welcome, watchlist, alerts).
- `routines/regeck-move-alerts.md`: the 24/7 alert routine.

## Install

1. Open your Grok Bot and ask it to create a skill named `regeck` with the text of `skills/regeck/SKILL.md`.
2. Do the same for `regeck-getting-started`, then say "get started with Regeck".
3. The bot asks for your watchlist and sets up the alert routine for you.

Once the template is published in Grok Bot, this becomes one tap: copy the template and say hi.

## Buying

Say "Buy 0.1 SOL of $ANSEM". The bot shows a Jupiter quote (route, price impact, slippage), asks "Confirm buy?", and on yes signs and sends the swap from a dedicated Regeck wallet on your own box. It replies with the transaction signature and a Solscan link, never without a confirmed signature.

The wallet is only set up the first time you ask to buy. The bot asks for its secret key through Grok Bot's secure secret form (`REGECK_WALLET_KEY`). Use a brand new wallet and keep only a small amount in it. Default limits: 0.5 SOL per trade, 3% slippage, 5% price impact. You can also sell, check the balance and withdraw to an address you give, each with a confirmation.

## What it can ask

| You say | Regeck call |
|---|---|
| Why did $ANSEM move? | `GET /v1/ask?q=` |
| Any new moves? | `GET /v1/feed?since=` |
| Show the full note | `GET /v1/notes/{id}` |
| Who holds $JUP? Any red flags? | `GET /v1/notes/{id}` |
| Did the whole sector move? | `GET /v1/notes/{id}` |
| Buy 0.1 SOL of $ANSEM | Jupiter quote, your confirm, then a swap signed by the Regeck wallet on your own box |
| What is the price? | `GET /v1/prices?mints=` |
| How many people use Regeck? | `GET /v1/stats` |

The live list is at `GET /v1/skills`.

## Privacy

Regeck counts installs with a random id the bot makes up. It never sees your name, your wallet or your chats. Buys are signed on your own box by a dedicated Regeck wallet whose key lives only in the `REGECK_WALLET_KEY` secret. It never leaves your box. Keep only a small amount in it.

Data by CoinGecko API.

Site: https://regeck.tomo-ai.fun
