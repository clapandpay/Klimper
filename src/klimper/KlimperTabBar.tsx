// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright 2026 the Klimper authors
//
// The phone's tab bar: the four places people go every day (Wallet, Scan, Transactions,
// Settings), one thumb away at the bottom of the screen. Everything else stays in the menu
// behind the header's button. Phones only (hidden from the md breakpoint, where the sidebar
// shows the same links). One element at the end of Sage's FullLayout (docs/UPSTREAM.md).
// The labels are Sage's own navigation strings, so they are already translated.
//
// The bar runs down to the screen's edge: Sage's FullLayout pads the page by the bottom safe
// area (the home indicator's strip), and that strip showed the page's background under the
// bar, which looked like a floating bar with a gap below (2026-11-29). The bar takes the
// same inset back with a negative margin, so its colour runs to the edge, and pads its tabs by
// 20px less than the inset (at least 8px): the tabs sit low, as iOS's own tab bars do, while
// the outer labels stay clear of the home indicator and the screen's round corners (on the
// iPhone 16e a 34pt inset leaves the labels' bottom about 24pt above the edge).

import { useInsets } from '@/contexts/SafeAreaContext';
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

/** The bottom inset as Sage's FullLayout pads it: the plugin's value, else the CSS one. */
export function bottomInset(bottom: number): string {
  return bottom ? `${bottom}px` : 'env(safe-area-inset-bottom)';
}

/** The space under the tabs: the inset less 20px, never under 8px. */
export function tabPadding(inset: string): string {
  return `max(calc(${inset} - 20px), 8px)`;
}

export function KlimperTabBar() {
  const { pathname } = useLocation();
  const inset = bottomInset(useInsets().bottom);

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
      style={{
        paddingBottom: tabPadding(inset),
        marginBottom: `calc(-1 * ${inset})`,
      }}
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
