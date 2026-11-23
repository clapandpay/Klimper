// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright 2026 the Klimper authors
//
// The first screen of a new install (no wallet yet), on the Beidwerk stage (canon v2: first
// steps live on the stage with a picture): the studio still of two brass coins at night under a
// flat veil, the mark, the name, one plain sentence and the two ways in. Rendered by Sage's
// Login page in place of its own Welcome (docs/UPSTREAM.md).

import { Trans } from '@lingui/react/macro';
import { useNavigate } from 'react-router-dom';
import mark from './mark-stage.svg';

export function KlimperWelcome() {
  const navigate = useNavigate();

  return (
    <section className='klimper-welcome' data-testid='klimper-welcome'>
      <div className='klimper-welcome-body'>
        <img src={mark} alt='' className='klimper-welcome-mark' />
        <h1 className='klimper-welcome-name'>Klimper</h1>
        <p className='klimper-welcome-tagline'>Clap and Pay</p>
        <p className='klimper-welcome-text'>
          {/* Sage's own sentence, so every catalog already has it (a missing string shows
              as a message id in a release build). */}
          <Trans>
            There aren&apos;t any wallets to log into yet. To get started,
            create a new wallet or import an existing one.
          </Trans>
        </p>
        <div className='klimper-welcome-actions'>
          <button
            type='button'
            className='klimper-action klimper-action-send'
            onClick={() => navigate('/create')}
          >
            <Trans>Create Wallet</Trans>
          </button>
          <button
            type='button'
            className='klimper-action klimper-action-scan'
            onClick={() => navigate('/import')}
          >
            <Trans>Import Wallet</Trans>
          </button>
        </div>
      </div>
    </section>
  );
}
