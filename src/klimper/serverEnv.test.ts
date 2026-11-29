// SPDX-License-Identifier: AGPL-3.0-or-later
import { afterEach, describe, expect, it, vi } from 'vitest';

async function load() {
  vi.resetModules();
  return import('./serverEnv');
}

describe('the servers a build talks to (TASK-170)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('are production unless the build asked for staging', async () => {
    vi.stubEnv('VITE_KLIMPER_STAGE', '');
    const env = await load();
    expect(env.stagingBuild).toBe(false);
    expect(env.NODEXCH_API).toBe('https://api.nodexch.com');
  });

  it('are staging in a build made with VITE_KLIMPER_STAGE=true', async () => {
    vi.stubEnv('VITE_KLIMPER_STAGE', 'true');
    const env = await load();
    expect(env.stagingBuild).toBe(true);
    expect(env.NODEXCH_API).toBe('https://api.stage.nodexch.com');
    const { NODEXCH_PRICES_URL } = await import('./price');
    expect(NODEXCH_PRICES_URL).toBe('https://api.stage.nodexch.com/api/prices');
  });

  it('stay production for any other value', async () => {
    vi.stubEnv('VITE_KLIMPER_STAGE', '1');
    expect((await load()).stagingBuild).toBe(false);
  });
});
