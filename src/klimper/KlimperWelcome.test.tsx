// @vitest-environment jsdom
// SPDX-License-Identifier: AGPL-3.0-or-later
// The welcome screen of a new install: the name, and the two ways in, each to its own page.

import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it } from 'vitest';

// The harness activates i18n for the Trans macro.
await import('./testHarness');
const { KlimperWelcome } = await import('./KlimperWelcome');

afterEach(cleanup);

function renderWelcome() {
  return render(
    <I18nProvider i18n={i18n}>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path='/' element={<KlimperWelcome />} />
          <Route path='/create' element={<div data-testid='create' />} />
          <Route path='/import' element={<div data-testid='import' />} />
        </Routes>
      </MemoryRouter>
    </I18nProvider>,
  );
}

it('names the app', () => {
  renderWelcome();
  expect(screen.getByRole('heading', { name: 'Klimper' })).toBeTruthy();
});

it.each([
  ['Create Wallet', 'create'],
  ['Import Wallet', 'import'],
])('%s opens /%s', (label, page) => {
  renderWelcome();
  fireEvent.click(screen.getByRole('button', { name: label }));
  expect(screen.getByTestId(page)).toBeTruthy();
});
