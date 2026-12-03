# Regeck for Grok Bot

Regeck is built on Grok Bot with CoinGecko API data. Add it to your Grok Bot and it can explain why any Solana token moved, with sourced numbers, and ping you when something on your watchlist moves hard. No code, no API key, no server.

## What is in here

- `skills/regeck/SKILL.md`: how the bot asks Regeck and how it answers.
- `WELCOME.md`: the first message a new owner sees.
- `skills/regeck-getting-started/SKILL.md`: the first chat with a new owner (welcome, watchlist, alerts).
- `routines/regeck-move-alerts.md`: the 24/7 alert routine.

## Install

1. Open your Grok Bot and ask it to create a skill named `regeck` with the text of `skills/regeck/SKILL.md`.
2. Do the same for `regeck-getting-started`, then say "get started with Regeck".
3. The bot asks for your watchlist and sets up the alert routine for you.

Once the template is published in Grok Bot, this becomes one tap: copy the template and say hi.

## What it can ask

| You say | Regeck call |
|---|---|
| Why did $BONK move? | `GET /v1/ask?q=` |
| Any new moves? | `GET /v1/feed?since=` |
| Show the full note | `GET /v1/notes/{id}` |
| Who holds $JUP? Any red flags? | `GET /v1/notes/{id}` |
| Did the whole sector move? | `GET /v1/notes/{id}` |
| Buy 0.1 SOL of $BONK | `GET /v1/buy/quote`, then a Blink from `/api/actions/buy?mint=` and a Jupiter link |
| What is the price? | `GET /v1/prices?mints=` |
| How many people use Regeck? | `GET /v1/stats` |

The live list is at `GET /v1/skills`.

## Privacy

Regeck counts installs with a random id the bot makes up. It never sees your name, your wallet or your chats. Buys are signed in your own wallet.

Data by CoinGecko API.

Site: https://regeck.tomo-ai.fun
