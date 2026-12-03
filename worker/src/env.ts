export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  AI?: Ai;
  /** CoinGecko Pro API key (Analyst plan or above). Worker secret only. */
  COINGECKO_API_KEY?: string;
  /** Soft cap on CoinGecko calls per UTC day, to protect the monthly credit budget. */
  DAILY_CALL_BUDGET?: string;
  SITE_URL?: string;
  SOLANA_RPC_URL?: string;
  PRICES: DurableObjectNamespace;
}

export class HttpError extends Error {
  constructor(public status: number, public code: string, message?: string) {
    super(message ?? code);
  }
}
