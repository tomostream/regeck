/** What the Regeck Grok Bot can do. The site's Skills section and the bot template both read this list. */
export const SKILLS = [
  { id: "why_moved", ask: "Why did $ANSEM move?", does: "Builds a fresh evidence pack and answers in a few sourced sentences, with a link to the full note.", data: ["Onchain pools", "OHLCV", "Trades", "Token info", "Top holders", "Categories", "Onchain categories", "Top gainers and losers", "Coin Insights", "News"], endpoint: "GET /v1/ask?q=" },
  { id: "latest_feed", ask: "Any new moves?", does: "Lists the newest notes Regeck wrote on its own. This is what the 24/7 routine checks.", data: ["Trending pools", "Watchlist prices", "Megafilter new pools"], endpoint: "GET /v1/feed?since=" },
  { id: "note", ask: "Show me the full note", does: "Returns one note with every figure, its source, and the price chart.", data: ["All sources in the note"], endpoint: "GET /v1/notes/{id}" },
  { id: "search_token", ask: "Find WIF", does: "Resolves a ticker, name, or mint to the Solana token with real volume.", data: ["Onchain pool search"], endpoint: "GET /v1/ask?q=" },
  { id: "holders_and_flags", ask: "Who holds $JUP? Any red flags?", does: "Top 10 holder share, holder count, mint and freeze authority, GT score, thin liquidity.", data: ["Top holders", "Token info", "Pools"], endpoint: "GET /v1/notes/{id}" },
  { id: "sector_check", ask: "Did the whole sector move?", does: "Compares the token with its CoinGecko category and its onchain category peers.", data: ["Categories", "Onchain categories"], endpoint: "GET /v1/notes/{id}" },
  { id: "buy_quote", ask: "Buy 0.1 SOL of $ANSEM", does: "Quotes a Jupiter swap, asks you to confirm, then signs from your Regeck wallet and returns the Solscan link. Keys stay on your own box.", data: ["Jupiter route", "Onchain price"], endpoint: "GET /api/actions/buy?mint=" },
  { id: "stats", ask: "How many people use Regeck?", does: "Real counters only: installs, questions, notes, page views.", data: ["Regeck metrics"], endpoint: "GET /v1/stats" },
] as const;
