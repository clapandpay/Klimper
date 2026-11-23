// @vitest-environment jsdom
// SPDX-License-Identifier: AGPL-3.0-or-later
// The welcome screen of a new install: the name, and the two ways in.

import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

const { renderScreen } = await import('./testHarness');
const { KlimperWelcome } = await import('./KlimperWelcome');

afterEach(cleanup);

it('names the app', () => {
  renderScreen(<KlimperWelcome />);
  expect(screen.getByRole('heading', { name: 'Klimper' })).toBeTruthy();
});

it.each(['Create Wallet', 'Import Wallet'])('%s leads on', (label) => {
  renderScreen(<KlimperWelcome />);
  fireEvent.click(screen.getByRole('button', { name: label }));
  // The harness renders any other route as "elsewhere": the click navigated away.
  expect(screen.getByTestId('elsewhere')).toBeTruthy();
});
