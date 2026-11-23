// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright 2026 the Klimper authors
//
// The phone's tab bar: the four places people go every day (Wallet, Scan, Transactions,
// Settings), one thumb away at the bottom of the screen. Everything else stays in the menu
// behind the header's button. Phones only (hidden from the md breakpoint, where the sidebar
// shows the same links). One element at the end of Sage's FullLayout (docs/UPSTREAM.md).
// The labels are Sage's own navigation strings, so they are already translated.

import { scanEnabled } from '@/lib/features';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { ArrowDownUp, Cog, ScanLine, WalletIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { SCANNER_ROUTE } from './scannerRoute';

interface Tab {
  readonly url: string;
  readonly icon: ReactNode;
  readonly label: ReactNode;
}

export function KlimperTabBar() {
  const { pathname } = useLocation();

  const tabs: Tab[] = [
    {
      url: '/wallet',
      icon: <WalletIcon aria-hidden='true' />,
      label: <Trans>Wallet</Trans>,
    },
    ...(scanEnabled
      ? [
          {
            url: SCANNER_ROUTE,
            icon: <ScanLine aria-hidden='true' />,
            label: <Trans>Scan</Trans>,
          },
        ]
      : []),
    {
      url: '/transactions',
      icon: <ArrowDownUp aria-hidden='true' />,
      label: <Trans>Transactions</Trans>,
    },
    {
      url: '/settings',
      icon: <Cog aria-hidden='true' />,
      label: <Trans>Settings</Trans>,
    },
  ];

  return (
    <nav
      className='klimper-tabbar md:hidden'
      data-testid='klimper-tabbar'
      aria-label={t`Main navigation`}
    >
      {tabs.map((tab) => {
        const active =
          pathname === tab.url || pathname.startsWith(`${tab.url}/`);
        return (
          <Link
            key={tab.url}
            to={tab.url}
            className='klimper-tab'
            aria-current={active ? 'page' : undefined}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
