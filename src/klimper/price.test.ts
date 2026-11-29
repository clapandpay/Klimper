// SPDX-License-Identifier: AGPL-3.0-or-later
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fetchPrices,
  lastPrices,
  NODEXCH_PRICES_URL,
  parseNodexch,
  resetPrices,
} from './price';

const CAT = 'a'.repeat(64);

function answers(table: Record<string, unknown | Error>) {
  const calls: string[] = [];
  const fetchFn = vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
    const url = String(input);
    calls.push(url);
    const key = Object.keys(table).find((k) => url.includes(k));
    const body = key === undefined ? new Error('no route') : table[key];
    if (body instanceof Error) throw body;
    return new Response(JSON.stringify(body), { status: 200 });
  });
  return {
    deps: { fetch: fetchFn as unknown as typeof fetch, now: () => 1_000 },
    calls,
  };
}

const nodexch = {
  at: 1,
  xch: { usd: 10, eur: 9 },
  cats: { [CAT]: { xch: 0.5, usd: 5, ask: 0.6 } },
};
const coingecko = { chia: { usd: 12 } };
const dexie = {
  tickers: [
    { base_currency: CAT.toUpperCase(), last_price: '0.25', ask: '0.3' },
  ],
};

describe('prices on mainnet', () => {
  beforeEach(() => {
    resetPrices();
    vi.restoreAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  it("come from nodexch's gateway, and no CoinGecko is asked for dollars", async () => {
    const { deps, calls } = answers({
      'nodexch.com': nodexch,
      'api.dexie.space': dexie,
    });
    const prices = await fetchPrices(false, 'USD', deps);
    expect(NODEXCH_PRICES_URL).toBe('https://api.nodexch.com/api/prices');
    expect(prices.source).toBe('nodexch');
    expect(prices.xchUsd).toBe(10);
    expect(prices.cats[CAT]).toEqual({ lastPrice: 0.5, askPrice: 0.6 });
    expect(calls[0]).toBe(NODEXCH_PRICES_URL);
    expect(calls.some((u) => u.includes('coingecko'))).toBe(false);
    expect(lastPrices()).toBe(prices);
    expect(console.warn).not.toHaveBeenCalled();
  });

  it('top up from dexie the CATs and asks nodexch lacks, never replacing its own', async () => {
    const OTHER = 'b'.repeat(64);
    const NO_ASK = 'c'.repeat(64);
    const { deps } = answers({
      'nodexch.com': {
        ...nodexch,
        cats: {
          [CAT]: { xch: 0.5, usd: 5, ask: 0.6 },
          [NO_ASK]: { xch: 0.1, usd: 1 },
        },
      },
      'api.dexie.space': {
        tickers: [
          { base_currency: CAT, last_price: '0.25', ask: '0.3' },
          { base_currency: OTHER, last_price: '2', ask: '2.5' },
          { base_currency: NO_ASK, last_price: '0.09', ask: '0.12' },
        ],
      },
    });
    const prices = await fetchPrices(false, 'USD', deps);
    expect(prices.source).toBe('nodexch');
    expect(prices.cats[CAT]).toEqual({ lastPrice: 0.5, askPrice: 0.6 });
    expect(prices.cats[OTHER]).toEqual({ lastPrice: 2, askPrice: 2.5 });
    expect(prices.cats[NO_ASK]).toEqual({ lastPrice: 0.1, askPrice: 0.12 });
  });

  it("keep nodexch's prices alone when dexie does not answer", async () => {
    const { deps } = answers({
      'nodexch.com': nodexch,
      'api.dexie.space': new Error('ECONNRESET'),
    });
    const prices = await fetchPrices(false, 'USD', deps);
    expect(prices.source).toBe('nodexch');
    expect(prices.cats).toEqual({ [CAT]: { lastPrice: 0.5, askPrice: 0.6 } });
  });

  it('fall back to CoinGecko and dexie while nodexch does not answer, warning once', async () => {
    const { deps, calls } = answers({
      nodexch: new Error('ECONNREFUSED'),
      coingecko: coingecko,
      'dexie.space': dexie,
    });
    const prices = await fetchPrices(false, 'USD', deps);
    expect(prices.source).toBe('fallback');
    expect(prices.xchUsd).toBe(12);
    expect(prices.cats[CAT]).toEqual({ lastPrice: 0.25, askPrice: 0.3 });
    expect(calls.some((u) => u.includes('api.dexie.space'))).toBe(true);
    await fetchPrices(false, 'USD', deps);
    expect(console.warn).toHaveBeenCalledTimes(1);
  });

  it('treat a malformed nodexch answer as no answer', async () => {
    const { deps } = answers({
      nodexch: { xch: { usd: 'ten' }, cats: {} },
      coingecko: coingecko,
      'dexie.space': dexie,
    });
    expect((await fetchPrices(false, 'USD', deps)).source).toBe('fallback');
    expect(parseNodexch({ xch: { usd: -1 }, cats: {} })).toBeNull();
    expect(parseNodexch(null)).toBeNull();
    // Odd asset ids are skipped, not fatal.
    expect(
      parseNodexch({ xch: { usd: 1 }, cats: { nope: { xch: 1 } } })?.cats,
    ).toEqual({});
  });

  it('keep the last prices when everything fails', async () => {
    const good = answers({ 'nodexch.com': nodexch });
    await fetchPrices(false, 'USD', good.deps);
    const bad = answers({});
    const prices = await fetchPrices(false, 'USD', bad.deps);
    expect(prices.xchUsd).toBe(10);
    expect(prices.source).toBe('nodexch');
  });

  it('are zeros when nothing was ever known', async () => {
    const prices = await fetchPrices(false, 'USD', answers({}).deps);
    expect(prices.xchUsd).toBe(0);
    expect(prices.cats).toEqual({});
  });
});

describe('prices on testnet', () => {
  beforeEach(() => resetPrices());

  it('are zero dollars, with dexie-testnet tickers for the ask prices', async () => {
    const { deps, calls } = answers({ 'api-testnet.dexie.space': dexie });
    const prices = await fetchPrices(true, 'USD', deps);
    expect(prices.source).toBe('testnet');
    expect(prices.xchUsd).toBe(0);
    expect(prices.cats[CAT]?.askPrice).toBe(0.3);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toContain('api-testnet.dexie.space');
  });
});

describe('prices in the display currency', () => {
  beforeEach(() => {
    resetPrices();
    vi.restoreAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  it('take a currency nodexch quotes from nodexch, without CoinGecko', async () => {
    const { deps, calls } = answers({ 'nodexch.com': nodexch });
    const prices = await fetchPrices(false, 'EUR', deps);
    expect(prices).toMatchObject({ xchUsd: 10, xchFiat: 9, currency: 'EUR' });
    expect(calls.some((u) => u.includes('coingecko'))).toBe(false);
  });

  it('ask CoinGecko for XCH in a currency nodexch lacks', async () => {
    const { deps, calls } = answers({
      'nodexch.com': nodexch,
      coingecko: { chia: { jpy: 1500 } },
    });
    const prices = await fetchPrices(false, 'JPY', deps);
    expect(prices).toMatchObject({
      xchUsd: 10,
      xchFiat: 1500,
      currency: 'JPY',
    });
    expect(calls.find((u) => u.includes('coingecko'))).toContain(
      'vs_currencies=jpy',
    );
  });

  it('fall back to CoinGecko for both dollars and the currency', async () => {
    const { deps } = answers({
      coingecko: { chia: { usd: 12, gbp: 9.5 } },
      dexie,
    });
    const prices = await fetchPrices(false, 'GBP', deps);
    expect(prices).toMatchObject({
      xchUsd: 12,
      xchFiat: 9.5,
      source: 'fallback',
    });
  });

  it('never show the last prices of another currency', async () => {
    await fetchPrices(false, 'USD', answers({ 'nodexch.com': nodexch }).deps);
    const prices = await fetchPrices(false, 'EUR', answers({}).deps);
    expect(prices).toMatchObject({ xchFiat: 0, currency: 'EUR', xchUsd: 10 });
  });
});
