// Modified by Klimper (2026): see docs/UPSTREAM.md
import { commands, events, NetworkKind } from '@/bindings';
import { WalletContext } from '@/contexts/WalletContext';
import { useContext, useEffect, useState } from 'react';

export interface NetworkState {
  network: NetworkKind | null;
  isTestnet: boolean;
  isUnknown: boolean;
}

export function useNetwork(): NetworkState {
  const [network, setNetwork] = useState<NetworkKind | null>(null);
  // Klimper: the network is read again when the wallet changes and whenever a sync starts.
  // It used to be read once, on mount: the price provider mounts before login, so it kept
  // the default network, and a switch to mainnet (a wallet's override or the default) left
  // prices on the testnet path, at zero, until the app was closed (2026-11-29).
  const fingerprint = useContext(WalletContext)?.wallet?.fingerprint ?? null;

  useEffect(() => {
    let cancelled = false;
    const read = () =>
      commands
        .getNetwork({})
        .then((data) => {
          if (!cancelled) setNetwork(data.kind);
        })
        .catch((error) => {
          console.error('Failed to get network:', error);
          if (!cancelled) setNetwork('mainnet');
        });

    void read();
    // A network switch restarts syncing on the new network.
    const unlisten = events.syncEvent.listen((event) => {
      if (event.payload.type === 'start') void read();
    });

    return () => {
      cancelled = true;
      void unlisten.then((stop) => stop());
    };
  }, [fingerprint]);

  return {
    network,
    isTestnet: network === 'testnet',
    isUnknown: network === null || network === 'unknown',
  };
}
