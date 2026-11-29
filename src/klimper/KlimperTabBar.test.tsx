// @vitest-environment jsdom
// SPDX-License-Identifier: AGPL-3.0-or-later
// The phone's tab bar: four places, the current one marked (also on its sub-pages), Scan only
// when scanning is on.

import { cleanup, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

const flags = vi.hoisted(() => ({ scanEnabled: true }));
vi.mock('@/lib/features', () => ({
  get scanEnabled() {
    return flags.scanEnabled;
  },
}));

const { renderScreen } = await import('./testHarness');
const { KlimperTabBar, bottomInset, tabPadding } =
  await import('./KlimperTabBar');

afterEach(() => {
  cleanup();
  flags.scanEnabled = true;
});

function tabs() {
  return screen.getAllByRole('link').map((link) => link.textContent);
}

it('shows Wallet, Scan, Transactions and Settings in that order', () => {
  renderScreen(<KlimperTabBar />, { path: '*', route: '/wallet' });
  expect(tabs()).toEqual(['Wallet', 'Scan', 'Transactions', 'Settings']);
  expect(
    screen.getAllByRole('link').map((link) => link.getAttribute('href')),
  ).toEqual(['/wallet', '/scanner', '/transactions', '/settings']);
  expect(
    screen.getByRole('navigation', { name: 'Main navigation' }),
  ).toBeTruthy();
});

it('marks the current place, including its sub-pages', () => {
  renderScreen(<KlimperTabBar />, { path: '*', route: '/wallet/token/xch' });
  expect(
    screen.getByRole('link', { name: 'Wallet' }).getAttribute('aria-current'),
  ).toBe('page');
  expect(
    screen.getByRole('link', { name: 'Settings' }).getAttribute('aria-current'),
  ).toBeNull();
});

it('does not mark a place whose path only starts the same', () => {
  renderScreen(<KlimperTabBar />, { path: '*', route: '/walletconnect' });
  expect(
    screen.getByRole('link', { name: 'Wallet' }).getAttribute('aria-current'),
  ).toBeNull();
});

it('leaves Scan out when scanning is off', () => {
  flags.scanEnabled = false;
  renderScreen(<KlimperTabBar />, { path: '*', route: '/settings' });
  expect(tabs()).toEqual(['Wallet', 'Transactions', 'Settings']);
  expect(
    screen.getByRole('link', { name: 'Settings' }).getAttribute('aria-current'),
  ).toBe('page');
});

// jsdom drops env() from styles, so the value is checked where it is made; on the phone the
// bar's padding and negative margin both use it (checked on the iPhone 16e, 2026-11-29).
it('takes the bottom inset as the layout pads it', () => {
  expect(bottomInset(0)).toBe('env(safe-area-inset-bottom)');
  expect(bottomInset(34)).toBe('34px');
  // The tabs sit low, above the home indicator: 20px less than the inset, never under 8px.
  expect(tabPadding('34px')).toBe('max(calc(34px - 20px), 8px)');
});
