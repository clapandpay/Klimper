// SPDX-License-Identifier: AGPL-3.0-or-later
// "Connect a website" at the top of the connected-websites page.
//
// The connect screen was reachable only through the header's button, which Sage hides on a
// phone, and through the empty state, which shows only once the list has loaded. So on a
// phone there was no way to paste a pairing code. This section is always there: paste, scan,
// or type a code. Every code goes through `offerXchonnectLink`, the one entry point the
// scanner and deep links use too, so the connect screen checks it and shows any problem.

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { readText } from '@tauri-apps/plugin-clipboard-manager';
import { Camera, ClipboardPaste } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { offerXchonnectLink, XCHONNECT_ROUTES } from './xchonnectLinkHandoff';

export function XchonnectConnectSection() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState<string | null>(null);

  const paste = async () => {
    setProblem(null);
    try {
      const text = (await readText())?.trim();
      if (text) offerXchonnectLink(text);
      else setProblem(t`The clipboard is empty.`);
    } catch {
      setProblem(t`Klimper could not read the clipboard.`);
    }
  };

  return (
    <Card data-testid='connect-section'>
      <CardHeader>
        <CardTitle className='text-base'>
          <Trans>Connect a website</Trans>
        </CardTitle>
        <CardDescription>
          <Trans>
            Press connect on the website. It shows a QR code: point the camera
            at it, or paste the code under it.
          </Trans>
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-3'>
        <div className='flex flex-wrap gap-2'>
          <Button onClick={() => void paste()}>
            <ClipboardPaste className='h-4 w-4 mr-2' aria-hidden='true' />
            <Trans>Paste</Trans>
          </Button>
          <Button
            variant='outline'
            onClick={() => navigate(XCHONNECT_ROUTES.connect)}
          >
            <Camera className='h-4 w-4 mr-2' aria-hidden='true' />
            <Trans>Scan</Trans>
          </Button>
        </div>
        {problem !== null && (
          <p className='text-sm text-destructive' role='alert'>
            {problem}
          </p>
        )}
        <form
          className='flex gap-2'
          onSubmit={(event) => {
            event.preventDefault();
            if (code.trim() !== '') offerXchonnectLink(code.trim());
          }}
        >
          <Textarea
            aria-label={t`Pairing code`}
            rows={1}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            className='font-mono text-xs min-h-[44px]'
            placeholder='xchonnect:v1?…'
          />
          <Button type='submit' variant='outline' disabled={code.trim() === ''}>
            <Trans>Check</Trans>
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
