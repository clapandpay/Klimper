// SPDX-License-Identifier: AGPL-3.0-or-later
// Where Klimper's prices come from (clapandpay TASK-113, owner's decision of 2026-10-07).
//
// One module fetches prices; nothing else does. Mainnet asks nodexch's gateway first
// (`GET https://api.nodexch.com/api/prices`, nodexch TASK-165, keyless by the owner's decision
// of 2026-11-29: XCH in USD and every CAT nodexch has seen traded). nodexch only prices CATs it
// saw trade, so dexie's tickers top up the CATs it lacks, and an ask it has none for; where
// nodexch has a price it wins (owner, 2026-11-29). While nodexch is not answering, everything
// comes from what Sage did before (CoinGecko for XCH, dexie's tickers for CATs). Testnet coins are worth
// nothing: TXCH is 0 USD, and dexie-testnet's tickers give CAT prices in TXCH, so every
// dollar value is 0 (the Klimper sound is silent there by its 0-dollar rule).
//
// `PriceContext` calls `fetchPrices` once a minute; `lastPrices` lets code outside React (the
// sound) read what it fetched without a request of its own.
//
// Sage's currency setting (`usePriceSettings`) picks the currency fiat values are shown in.
// nodexch quotes XCH in the currencies it lists under `xch`; for any other one, XCH's price in
// it comes from CoinGecko, as in Sage. Dollars are always kept too: the sound and the
// approval screens weigh in dollars whatever the display currency.

import { dexieApiUrl } from '@/lib/urls';
import { NODEXCH_API } from './serverEnv';

/** A CAT's price in XCH, as Sage's `PriceContext` keeps it. */
export interface CatPrice {
  lastPrice: number | null;
  askPrice: number | null;
}

export interface Prices {
  xchUsd: number;
  /** XCH in `currency`, the display currency. Equals `xchUsd` for USD. */
  xchFiat: number;
  currency: string;
  cats: Record<string, CatPrice>;
  source: 'nodexch' | 'fallback' | 'testnet';
  /** Unix milliseconds of the fetch. */
  at: number;
}

// The gateway's host (staging in a staging build, serverEnv.ts): nodexch.com itself is the
// static site, where this path is a 404.
export const NODEXCH_PRICES_URL = `${NODEXCH_API}/api/prices`;
function coingeckoUrl(currencies: string[]): string {
  return `https://api.coingecko.com/api/v3/simple/price?ids=chia&vs_currencies=${currencies.join(',')}`;
}
const PRICE_TIMEOUT_MS = 5000;

interface PriceDeps {
  fetch: typeof fetch;
  now: () => number;
}

let last: Prices | null = null;
let warned = false;

/** The prices of the last successful fetch, or null before the first one. */
export function lastPrices(): Prices | null {
  return last;
}

/** Forget the prices: tests, and price lookups turned off. */
export function resetPrices() {
  last = null;
  warned = false;
}

function positive(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

async function getJson(
  deps: PriceDeps,
  url: string,
  init?: RequestInit,
): Promise<unknown> {
  const response = await deps.fetch(url, {
    ...init,
    headers: { accept: 'application/json', ...(init?.headers ?? {}) },
    signal: AbortSignal.timeout(PRICE_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/**
 * nodexch's `/api/prices` (TASK-112): `{at, xch: {usd, eur}, cats: {<asset_id>: {xch, usd,
 * ask?}}}`. Anything malformed is a failure, and the caller falls back.
 */
export function parseNodexch(body: unknown):
  | (Omit<Prices, 'at' | 'source' | 'xchFiat' | 'currency'> & {
      xchIn: Record<string, number>;
    })
  | null {
  if (!isRecord(body) || !isRecord(body.xch) || !isRecord(body.cats)) {
    return null;
  }
  const xchUsd = positive(body.xch.usd);
  if (xchUsd === null) return null;
  const xchIn: Record<string, number> = {};
  for (const [code, value] of Object.entries(body.xch)) {
    const price = positive(value);
    if (price !== null && /^[a-z]{3}$/.test(code)) xchIn[code] = price;
  }
  const cats: Record<string, CatPrice> = {};
  for (const [assetId, entry] of Object.entries(body.cats)) {
    if (!isRecord(entry) || !/^[0-9a-f]{64}$/i.test(assetId)) continue;
    cats[assetId.toLowerCase()] = {
      lastPrice: positive(entry.xch),
      askPrice: positive(entry.ask),
    };
  }
  return { xchUsd, xchIn, cats };
}

/** dexie's `v3/prices/tickers`, as Sage read it. */
function parseDexie(body: unknown): Record<string, CatPrice> {
  const cats: Record<string, CatPrice> = {};
  if (!isRecord(body) || !Array.isArray(body.tickers)) return cats;
  for (const ticker of body.tickers) {
    if (!isRecord(ticker) || typeof ticker.base_currency !== 'string') continue;
    cats[ticker.base_currency.toLowerCase()] = {
      lastPrice: positive(Number(ticker.last_price)),
      askPrice: positive(Number(ticker.ask)),
    };
  }
  return cats;
}

function warnOnce(what: string, error: unknown) {
  if (warned) return;
  warned = true;
  console.warn(`klimper prices: ${what}:`, error);
}

/**
 * Fetch the prices for the network. Never throws: a network that answers nothing gives the
 * last known prices, or zeros when there are none.
 */
export async function fetchPrices(
  isTestnet: boolean,
  currency = 'USD',
  deps: PriceDeps = { fetch: (...a) => fetch(...a), now: Date.now },
): Promise<Prices> {
  const code = /^[a-z]{3}$/i.test(currency) ? currency.toLowerCase() : 'usd';
  const shown = code.toUpperCase();
  let prices: Prices | null = null;
  if (isTestnet) {
    // Nothing on testnet is worth a dollar. CAT tickers are kept for the ask prices Sage shows.
    let cats: Record<string, CatPrice> = {};
    try {
      cats = parseDexie(
        await getJson(deps, dexieApiUrl('v3/prices/tickers', true)),
      );
    } catch (error) {
      warnOnce('dexie testnet', error);
    }
    prices = {
      xchUsd: 0,
      xchFiat: 0,
      currency: shown,
      cats,
      source: 'testnet',
      at: deps.now(),
    };
  } else {
    prices = (await fromNodexch(deps, code)) ?? (await fallback(deps, code));
  }
  if (prices !== null) last = prices;
  if (prices !== null) return prices;
  // Nothing answered: the last prices, unless they are in another currency.
  if (last !== null && last.currency === shown) return last;
  return {
    xchUsd: last?.xchUsd ?? 0,
    xchFiat: 0,
    currency: shown,
    cats: last?.cats ?? {},
    source: 'fallback',
    at: deps.now(),
  };
}

/** XCH in `code` from CoinGecko, or null. */
async function coingeckoXch(
  deps: PriceDeps,
  code: string,
): Promise<number | null> {
  try {
    const body = await getJson(deps, coingeckoUrl([code]));
    return isRecord(body) && isRecord(body.chia)
      ? positive(body.chia[code])
      : null;
  } catch (error) {
    warnOnce(`CoinGecko has no XCH price in ${code}`, error);
    return null;
  }
}

async function fromNodexch(
  deps: PriceDeps,
  code: string,
): Promise<Prices | null> {
  try {
    const parsed = parseNodexch(await getJson(deps, NODEXCH_PRICES_URL));
    if (parsed !== null) {
      const { xchIn, cats: own, ...rest } = parsed;
      const cats = await toppedUp(deps, own);
      const xchFiat =
        xchIn[code] ??
        (await coingeckoXch(deps, code)) ??
        (last?.currency === code.toUpperCase() ? last.xchFiat : 0);
      return {
        ...rest,
        cats,
        xchFiat,
        currency: code.toUpperCase(),
        source: 'nodexch',
        at: deps.now(),
      };
    }
    warnOnce(
      'nodexch not answering, using CoinGecko and dexie',
      new Error('malformed answer'),
    );
  } catch (error) {
    warnOnce('nodexch not answering, using CoinGecko and dexie', error);
  }
  return null;
}

/**
 * nodexch's CAT prices, with dexie's for the CATs nodexch has no trade of and the asks it has
 * none for. nodexch's own numbers are never replaced. Without dexie, nodexch's alone.
 */
async function toppedUp(
  deps: PriceDeps,
  own: Record<string, CatPrice>,
): Promise<Record<string, CatPrice>> {
  let dexie: Record<string, CatPrice>;
  try {
    dexie = parseDexie(
      await getJson(deps, dexieApiUrl('v3/prices/tickers', false)),
    );
  } catch (error) {
    warnOnce('dexie not answering, nodexch prices only', error);
    return own;
  }
  const cats = { ...dexie };
  for (const [assetId, price] of Object.entries(own)) {
    cats[assetId] = {
      lastPrice: price.lastPrice ?? dexie[assetId]?.lastPrice ?? null,
      askPrice: price.askPrice ?? dexie[assetId]?.askPrice ?? null,
    };
  }
  return cats;
}

async function fallback(deps: PriceDeps, code: string): Promise<Prices | null> {
  const [xch, cats] = await Promise.allSettled([
    getJson(deps, coingeckoUrl(code === 'usd' ? ['usd'] : [code, 'usd'])),
    getJson(deps, dexieApiUrl('v3/prices/tickers', false)),
  ]);
  const chia =
    xch.status === 'fulfilled' &&
    isRecord(xch.value) &&
    isRecord(xch.value.chia)
      ? xch.value.chia
      : {};
  const xchUsd = positive(chia.usd);
  const xchFiat = positive(chia[code]);
  if (xchUsd === null && cats.status === 'rejected') return null;
  const sameCurrency = last?.currency === code.toUpperCase();
  return {
    // No XCH price: keep the last one we had rather than showing zeros for a blip.
    xchUsd: xchUsd ?? last?.xchUsd ?? 0,
    xchFiat: xchFiat ?? (sameCurrency ? (last?.xchFiat ?? 0) : 0),
    currency: code.toUpperCase(),
    cats:
      cats.status === 'fulfilled' ? parseDexie(cats.value) : (last?.cats ?? {}),
    source: 'fallback',
    at: deps.now(),
  };
}

/**
 * A value in the display currency, in dollars: the sound weighs in dollars whatever currency
 * the screens show. Zero when either XCH price is missing.
 */
export function fiatToUsd(value: number): number {
  const prices = last;
  if (!prices || prices.xchFiat <= 0 || !Number.isFinite(value)) return 0;
  return (value * prices.xchUsd) / prices.xchFiat;
}
