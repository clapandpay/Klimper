// @vitest-environment jsdom
// SPDX-License-Identifier: AGPL-3.0-or-later
// The connected-websites list (clapandpay TASK-084).

import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { SessionSummary } from './xchonnect';

vi.mock('@/components/Layout', () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock('@/components/Header', () => ({
  default: ({ title, children }: { title: string; children?: unknown }) => (
    <h1>
      {title}
      {children as never}
    </h1>
  ),
}));
vi.mock('@/hooks/useBiometric', () => ({
  useBiometric: () => ({ promptIfEnabled: () => Promise.resolve(true) }),
}));
vi.mock('theme-o-rama', () => ({
  useTheme: () => ({ currentTheme: { mostLike: 'light' } }),
}));
vi.mock('@/lib/features', () => ({ xchonnectEnabled: true }));

const readText = vi.fn();
vi.mock('@tauri-apps/plugin-clipboard-manager', () => ({
  readText: () => readText(),
}));
const offerXchonnectLink = vi.fn();
vi.mock('./xchonnectLinkHandoff', async (original) => ({
  ...(await original<typeof import('./xchonnectLinkHandoff')>()),
  offerXchonnectLink: (raw: string) => offerXchonnectLink(raw),
}));

const listSessions = vi.fn();
const endSession = vi.fn();
const rotateSessionKeys = vi.fn();
const pendingApprovals = vi.fn();
const pushStatus = vi.fn();

vi.mock('./xchonnect', () => ({
  xchonnect: {
    status: () =>
      Promise.resolve({
        developerModeAllowed: true,
        fingerprint: 1,
        chainId: 'mainnet',
        sessionCount: 0,
        keyringService: 'com.clapandpay.klimper.xchonnect',
      }),
    listSessions: () => listSessions(),
    endSession: (id: string) => endSession(id),
    rotateSessionKeys: (id: string) => rotateSessionKeys(id),
    pendingApprovals: () => pendingApprovals(),
    pushStatus: () => pushStatus(),
  },
  XCHONNECT_EVENTS: {
    sessions: 'sessions',
    session: 'session',
    approval: 'approval',
    approvalResolved: 'approval-resolved',
    push: 'push',
  },
  onXchonnectEvent: () => Promise.resolve(() => undefined),
}));

const { renderScreen } = await import('../testHarness');
const XchonnectDapps = (await import('./XchonnectDapps')).default;

const session: SessionSummary = {
  sessionId: 'sess-1',
  dapp: 'pengui.xyz',
  domainUnicode: 'pengui.xyz',
  domainDiffers: false,
  warnings: [],
  dappName: 'Pengui',
  chainId: 'mainnet',
  createdAt: 1_760_000_000,
  epoch: 2,
  sasConfirmed: true,
  needsRepair: false,
  revoked: false,
  rotating: false,
  developerMode: false,
  methods: ['chainId', 'connect', 'signCoinSpends'],
  exposedKeys: [`0x${'a'.repeat(96)}`],
  limits: {},
  optionLimit: { perRequest: 1, perDay: 5 },
  allowAggSigUnsafe: false,
  allowUnknownContracts: false,
  allReceiveKeys: false,
  connected: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  pendingApprovals.mockResolvedValue([]);
  pushStatus.mockResolvedValue({ enabled: false, permission: null });
  endSession.mockResolvedValue(null);
  rotateSessionKeys.mockResolvedValue(null);
});

afterEach(cleanup);

/** Opens the info dot inside `testId` and returns what it says. */
async function hintText(testId: string): Promise<string> {
  const dot = screen
    .getByTestId(testId)
    .querySelector<HTMLButtonElement>('button.klimper-hint');
  if (dot === null) throw new Error(`no info dot in ${testId}`);
  fireEvent.click(dot);
  return waitFor(() => {
    const open = document.body.querySelector('.klimper-hint-body');
    if (open === null) throw new Error('the info dot did not open');
    return open.textContent ?? '';
  });
}

it('explains how to connect when nothing is connected', async () => {
  listSessions.mockResolvedValue([]);
  renderScreen(<XchonnectDapps />);

  await waitFor(() => expect(screen.getByTestId('empty-state')).toBeDefined());
  expect(screen.getByTestId('empty-state').textContent).toMatch(
    /press its connect button, and scan or paste the code/,
  );
});

it('says it is still looking while the plugin has not answered, and can connect already', async () => {
  listSessions.mockReturnValue(new Promise(() => undefined));
  renderScreen(<XchonnectDapps />);

  await waitFor(() =>
    expect(screen.getByTestId('loading-state')).toBeDefined(),
  );
  expect(screen.queryByTestId('empty-state')).toBeNull();
  // The connect section does not wait for the list (a phone had no way in while it hung).
  expect(screen.getByTestId('connect-section')).toBeDefined();
});

it('hands a pasted pairing code to the connect screen', async () => {
  listSessions.mockResolvedValue([]);
  readText.mockResolvedValue('  xchonnect:v1?r=abc&s=def \n');
  renderScreen(<XchonnectDapps />);

  const section = await waitFor(() => screen.getByTestId('connect-section'));
  fireEvent.click(within(section).getByRole('button', { name: 'Paste' }));
  await waitFor(() =>
    expect(offerXchonnectLink).toHaveBeenCalledWith('xchonnect:v1?r=abc&s=def'),
  );
});

it('says so when the clipboard is empty, and hands over nothing', async () => {
  listSessions.mockResolvedValue([]);
  readText.mockResolvedValue('');
  renderScreen(<XchonnectDapps />);

  const section = await waitFor(() => screen.getByTestId('connect-section'));
  fireEvent.click(within(section).getByRole('button', { name: 'Paste' }));
  await waitFor(() =>
    expect(within(section).getByRole('alert').textContent).toMatch(
      /clipboard is empty/,
    ),
  );
  expect(offerXchonnectLink).not.toHaveBeenCalled();
});

it('hands a typed pairing code over when Check is pressed', async () => {
  listSessions.mockResolvedValue([]);
  renderScreen(<XchonnectDapps />);

  const section = await waitFor(() => screen.getByTestId('connect-section'));
  const connect = within(section).getByRole('button', { name: 'Check' });
  expect((connect as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(within(section).getByLabelText('Pairing code'), {
    target: { value: 'xchonnect:v1?r=abc&s=def' },
  });
  fireEvent.click(connect);
  expect(offerXchonnectLink).toHaveBeenCalledWith('xchonnect:v1?r=abc&s=def');
});

it('lists a session as one row, with what it may call behind the info dot', async () => {
  listSessions.mockResolvedValue([session]);
  renderScreen(<XchonnectDapps />);

  await waitFor(() => expect(screen.getByTestId('dapp-row')).toBeDefined());
  const row = screen.getByTestId('dapp-row').textContent ?? '';
  expect(row).toContain('pengui.xyz');
  expect(row).toContain('listening for requests');
  expect(row).toContain('keys renewed 2 times');
  expect(row).toContain('no limits');
  expect(row).toContain('3 permissions');
  expect(row).not.toContain('chainId, connect, signCoinSpends');

  const permissions = await hintText('dapp-row');
  expect(permissions).toContain('chainId, connect, signCoinSpends');
  expect(permissions).toContain('Sees one address of its own.');
  expect(permissions).toContain('No option contracts or loans.');
});

it('keeps many connections compact: one list, one row each', async () => {
  listSessions.mockResolvedValue(
    Array.from({ length: 12 }, (_, index) => ({
      ...session,
      sessionId: `sess-${index}`,
    })),
  );
  renderScreen(<XchonnectDapps />);

  await waitFor(() =>
    expect(screen.getAllByTestId('dapp-row')).toHaveLength(12),
  );
  expect(screen.getAllByTestId('dapp-list')).toHaveLength(1);
});

it('shows both domain forms and every warning on the card', async () => {
  listSessions.mockResolvedValue([
    {
      ...session,
      domainUnicode: 'pengúi.xyz',
      domainDiffers: true,
      warnings: ['NonAscii'],
    },
  ]);
  renderScreen(<XchonnectDapps />);

  await waitFor(() =>
    expect(screen.getByTestId('domain-ascii').textContent).toContain(
      'pengui.xyz',
    ),
  );
  expect(screen.getByTestId('domain-warning')).toBeDefined();
});

it('marks a session that lost its state as unusable', async () => {
  listSessions.mockResolvedValue([
    { ...session, needsRepair: true, connected: false },
  ]);
  renderScreen(<XchonnectDapps />);

  await waitFor(() => expect(screen.getByTestId('needs-repair')).toBeDefined());
  expect(screen.getByTestId('needs-repair').textContent).toMatch(
    /cannot be used/,
  );
  expect(await hintText('needs-repair')).toMatch(/restored from a backup/);
});

it('marks a session whose dangerous permissions are on', async () => {
  listSessions.mockResolvedValue([
    { ...session, allowAggSigUnsafe: true, allowUnknownContracts: true },
  ]);
  renderScreen(<XchonnectDapps />);

  await waitFor(() =>
    expect(screen.getByTestId('dangerous-switch-warning')).toBeDefined(),
  );
  expect(screen.getByTestId('dangerous-switch-warning').textContent).toMatch(
    /Unsafe signatures and unreadable contracts allowed/,
  );
  expect(await hintText('dangerous-switch-warning')).toMatch(
    /unsafe signatures and contracts Klimper cannot read/,
  );
});

it('asks once before ending a connection, since its button is a small icon', async () => {
  listSessions.mockResolvedValue([session]);
  renderScreen(<XchonnectDapps />);

  await waitFor(() => screen.getByRole('button', { name: 'End connection' }));
  listSessions.mockResolvedValue([]);
  fireEvent.click(screen.getByRole('button', { name: 'End connection' }));

  const asked = await screen.findByTestId('end-confirm');
  expect(asked.textContent).toContain('pengui.xyz');
  expect(endSession).not.toHaveBeenCalled();
  fireEvent.click(
    within(asked).getByRole('button', { name: 'End connection' }),
  );

  await waitFor(() => expect(endSession).toHaveBeenCalledWith('sess-1'));
  await waitFor(() => expect(screen.getByTestId('empty-state')).toBeDefined());
});

it('keeps the connection when the question is answered with no', async () => {
  listSessions.mockResolvedValue([session]);
  renderScreen(<XchonnectDapps />);

  await waitFor(() => screen.getByRole('button', { name: 'End connection' }));
  fireEvent.click(screen.getByRole('button', { name: 'End connection' }));
  fireEvent.click(
    within(await screen.findByTestId('end-confirm')).getByRole('button', {
      name: 'Keep it',
    }),
  );

  await waitFor(() => expect(screen.queryByTestId('end-confirm')).toBeNull());
  expect(endSession).not.toHaveBeenCalled();
  expect(screen.getByTestId('dapp-row')).toBeDefined();
});

it('says one permission and one limit in the singular', async () => {
  listSessions.mockResolvedValue([
    { ...session, methods: ['chainId'], limits: { xch: { perDay: '1' } } },
  ]);
  renderScreen(<XchonnectDapps />);

  await waitFor(() => expect(screen.getByTestId('dapp-row')).toBeDefined());
  const row = screen.getByTestId('dapp-row').textContent ?? '';
  expect(row).toContain('1 permission');
  expect(row).not.toContain('1 permissions');
  expect(row).toContain('1 limit');
  expect(row).not.toContain('1 limits');
});

it('renews the keys of a live connection', async () => {
  listSessions.mockResolvedValue([session]);
  renderScreen(<XchonnectDapps />);

  await waitFor(() => screen.getByRole('button', { name: 'Renew keys' }));
  listSessions.mockResolvedValue([{ ...session, rotating: true }]);
  fireEvent.click(screen.getByRole('button', { name: 'Renew keys' }));

  await waitFor(() => expect(rotateSessionKeys).toHaveBeenCalledWith('sess-1'));
  await waitFor(() =>
    expect(screen.getByText('keys being renewed')).toBeDefined(),
  );
  expect(
    (screen.getByRole('button', { name: 'Renew keys' }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
});

it('cannot renew a connection that is not listening', async () => {
  listSessions.mockResolvedValue([{ ...session, connected: false }]);
  renderScreen(<XchonnectDapps />);

  await waitFor(() => screen.getByRole('button', { name: 'Renew keys' }));
  expect(
    (screen.getByRole('button', { name: 'Renew keys' }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
});

it('marks a revoked connection and only offers to remove it', async () => {
  listSessions.mockResolvedValue([
    { ...session, revoked: true, connected: false },
  ]);
  renderScreen(<XchonnectDapps />);

  await waitFor(() => expect(screen.getByTestId('revoked')).toBeDefined());
  expect(screen.getByTestId('revoked').textContent).toMatch(
    /Klimper ended this connection/,
  );
  expect(await hintText('revoked')).toMatch(
    /withdrew the key this connection was made with/,
  );
  expect(screen.queryByRole('button', { name: 'Renew keys' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'What it may do' })).toBeNull();
  listSessions.mockResolvedValue([]);
  fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
  await waitFor(() => expect(endSession).toHaveBeenCalledWith('sess-1'));
});

it('points at the approval screen when something is waiting', async () => {
  listSessions.mockResolvedValue([session]);
  pendingApprovals.mockResolvedValue([
    {
      id: 'a1',
      sessionId: 'sess-1',
      dapp: 'pengui.xyz',
      method: 'signCoinSpends',
      requestId: 'r1',
      expiresAt: 0,
      kind: 'request',
      prompt: {},
    },
  ]);
  renderScreen(<XchonnectDapps />);

  await waitFor(() =>
    expect(screen.getByTestId('waiting-banner')).toBeDefined(),
  );
});

it('says where the connection keys live, and that it is not the signing keychain', async () => {
  listSessions.mockResolvedValue([]);
  renderScreen(<XchonnectDapps />);

  await waitFor(() =>
    expect(
      screen.getByText(/com\.clapandpay\.klimper\.xchonnect/),
    ).toBeDefined(),
  );
  expect(
    screen.getByText(/separate from the keys that sign your money/),
  ).toBeDefined();
});

it('opens on the connection that was just made, with the way back to the wallet', async () => {
  listSessions.mockResolvedValue([session]);
  renderScreen(<XchonnectDapps />, { state: { connected: 'sess-1' } });

  await waitFor(() =>
    expect(screen.getByTestId('connected-banner')).toBeDefined(),
  );
  expect(screen.getByTestId('connected-banner').textContent).toContain(
    'Connected to pengui.xyz',
  );
  expect(
    screen.getByRole('button', { name: 'Back to my wallet' }),
  ).toBeDefined();
});

it('shows no banner for a connection that is not in the list', async () => {
  listSessions.mockResolvedValue([session]);
  renderScreen(<XchonnectDapps />, { state: { connected: 'someone-else' } });

  await waitFor(() => expect(screen.getByTestId('dapp-row')).toBeDefined());
  expect(screen.queryByTestId('connected-banner')).toBeNull();
});

it('says so when notifications are refused and wake-ups are built in', async () => {
  listSessions.mockResolvedValue([session]);
  pushStatus.mockResolvedValue({ enabled: true, permission: 'denied' });
  renderScreen(<XchonnectDapps />);

  await waitFor(() => expect(screen.getByTestId('push-denied')).toBeDefined());
  expect(screen.getByTestId('push-denied').textContent).toMatch(
    /only sees a request from a website while it is open/,
  );
});

it.each([
  ['granted', true],
  ['undetermined', true],
  ['denied', false],
])(
  'stays quiet about notifications when they are %s (wake-ups built in: %s)',
  async (permission, enabled) => {
    listSessions.mockResolvedValue([session]);
    pushStatus.mockResolvedValue({ enabled, permission });
    renderScreen(<XchonnectDapps />);

    await waitFor(() => expect(screen.getByTestId('dapp-row')).toBeDefined());
    // A build without a gateway has no wake-ups to explain, whatever the phone says.
    expect(screen.queryByTestId('push-denied')).toBeNull();
  },
);
