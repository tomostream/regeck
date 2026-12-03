# Routine: regeck-move-alerts

Schedule: every 30 minutes (the owner can change it).

Job:

1. Read `regeck last seen` from memory (a millisecond timestamp, 0 if missing).
2. Fetch `GET https://regeck.gooddevweb3.workers.dev/v1/feed?since=<last seen>&limit=10` with the header `x-regeck-client: grok-bot-routine`.
3. Keep notes whose symbol or mint is on `regeck watchlist`. If the watchlist is empty, keep notes with a 1h move of 10% or more either way.
4. If nothing is left, stay silent.
5. Otherwise send the owner one short message: per note, the headline, one sentence of the summary, and the link. End with `Data by CoinGecko API`.
6. Save the newest `createdAt` as `regeck last seen`.
