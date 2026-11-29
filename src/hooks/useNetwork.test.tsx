// @vitest-environment jsdom
// SPDX-License-Identifier: AGPL-3.0-or-later
// Klimper: the network follows a switch (2026-11-29). Read once on mount, it kept the default
// network for the price provider, which mounts before login, and mainnet prices stayed zero.

import { act, renderHook, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WalletInfo } from '@/bindings';
import { WalletContext } from '@/contexts/WalletContext';

type SyncListener = (event: { payload: { type: string } }) => void;
const sync = vi.hoisted(() => ({
  getNetwork: vi.fn(),
  stop: vi.fn(),
  listener: null as SyncListener | null,
}));
const { getNetwork, stop } = sync;
const onSync = (type: string) => sync.listener?.({ payload: { type } });

vi.mock('@/bindings', () => ({
  commands: { getNetwork: () => sync.getNetwork() },
  events: {
    syncEvent: {
      listen: (listener: SyncListener) => {
        sync.listener = listener;
        return Promise.resolve(sync.stop);
      },
    },
  },
}));

// The real context module loads the themes; the hook only reads the context object.
vi.mock('@/contexts/WalletContext', async () => {
  const { createContext } = await import('react');
  return { WalletContext: createContext<unknown>(undefined) };
});

const { useNetwork } = await import('./useNetwork');

function withWallet(fingerprint: number | null) {
  const wallet =
    fingerprint === null ? null : ({ fingerprint } as unknown as WalletInfo);
  return ({ children }: { children: ReactNode }) => (
    <WalletContext.Provider value={{ wallet } as never}>
      {children}
    </WalletContext.Provider>
  );
}

describe('useNetwork', () => {
  beforeEach(() => {
    getNetwork.mockReset();
    stop.mockReset();
    sync.listener = null;
  });

  it('reads the network again when a sync starts, as it does after a switch', async () => {
    getNetwork.mockResolvedValue({ kind: 'testnet' });
    const { result } = renderHook(() => useNetwork(), {
      wrapper: withWallet(1),
    });
    await waitFor(() => expect(result.current.isTestnet).toBe(true));

    getNetwork.mockResolvedValue({ kind: 'mainnet' });
    act(() => onSync('start'));
    await waitFor(() => expect(result.current.network).toBe('mainnet'));
    expect(result.current.isTestnet).toBe(false);
  });

  it('ignores other sync events', async () => {
    getNetwork.mockResolvedValue({ kind: 'testnet' });
    renderHook(() => useNetwork(), { wrapper: withWallet(1) });
    await waitFor(() => expect(getNetwork).toHaveBeenCalledTimes(1));
    act(() => onSync('coin_state'));
    expect(getNetwork).toHaveBeenCalledTimes(1);
  });

  it('reads the network again when the wallet changes, as after login', async () => {
    getNetwork.mockResolvedValue({ kind: 'testnet' });
    let fingerprint: number | null = null;
    const { result, rerender } = renderHook(() => useNetwork(), {
      wrapper: ({ children }) => withWallet(fingerprint)({ children }),
    });
    await waitFor(() => expect(result.current.isTestnet).toBe(true));

    getNetwork.mockResolvedValue({ kind: 'mainnet' });
    fingerprint = 2;
    rerender();
    await waitFor(() => expect(result.current.network).toBe('mainnet'));
    // The listener of the first render was let go.
    expect(stop).toHaveBeenCalled();
  });

  it('works without a wallet provider', async () => {
    getNetwork.mockResolvedValue({ kind: 'mainnet' });
    const { result } = renderHook(() => useNetwork());
    await waitFor(() => expect(result.current.network).toBe('mainnet'));
  });
});
