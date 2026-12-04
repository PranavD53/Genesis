import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from '../../src/context/AuthContext';
import { AuthModal } from '../../src/components/auth/AuthModal';

type Handler = (body: any) => { status?: number; json: unknown };

/** Routes fetch calls to per-path handlers and records what was sent. */
function stubApi(handlers: Record<string, Handler>) {
  const calls: Array<{ path: string; body: any }> = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input).split('?')[0];
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ path, body });
      const h = handlers[path];
      const { status = 200, json } = h ? h(body) : { status: 503, json: { error: 'storage_unavailable' } };
      return new Response(JSON.stringify(json), { status, headers: { 'Content-Type': 'application/json' } });
    })
  );
  return calls;
}

const USER = { id: '11111111-1111-4111-8111-111111111111', email: 'founder@example.com', fullName: 'Test Founder' };

const OpenButton: React.FC = () => {
  const { openAuthModal, user } = useAuth();
  return (
    <>
      <button onClick={() => openAuthModal('signin')}>Open sign in</button>
      <span data-testid="who">{user ? user.email : 'signed out'}</span>
    </>
  );
};

function renderAuth() {
  return render(
    <AuthProvider>
      <OpenButton />
      <AuthModal />
    </AuthProvider>
  );
}

describe('AuthModal', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it('is a labelled modal dialog that closes on Escape and returns focus', async () => {
    stubApi({});
    const user = userEvent.setup();
    renderAuth();
    const opener = screen.getByRole('button', { name: 'Open sign in' });
    await user.click(opener);

    const dialog = screen.getByRole('dialog', { name: 'Sign in with password' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    // Inputs are reachable by their visible labels.
    expect(screen.getByLabelText('Registered Email Address')).toBeTruthy();
    expect(screen.getByLabelText('Password')).toBeTruthy();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it('keeps Tab focus inside the dialog', async () => {
    stubApi({});
    const user = userEvent.setup();
    renderAuth();
    await user.click(screen.getByRole('button', { name: 'Open sign in' }));
    const dialog = screen.getByRole('dialog');
    for (let i = 0; i < 12; i++) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
  });

  it('signs in with a code and can trust the device', async () => {
    const calls = stubApi({
      '/api/auth/request-otp': () => ({ json: { ok: true } }),
      '/api/auth/verify-otp': () => ({ json: { token: 'session.sig', user: USER, isNewAccount: false, deviceToken: 'device.sig' } })
    });
    const user = userEvent.setup();
    renderAuth();
    await user.click(screen.getByRole('button', { name: 'Open sign in' }));
    await user.type(screen.getByLabelText('Registered Email Address'), USER.email);
    await user.type(screen.getByLabelText('Password'), 'Secret#123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    const code = await screen.findByLabelText('6-Digit Email Code');
    await user.type(code, '123456');
    await user.click(screen.getByRole('checkbox', { name: /trust this device/i }));
    await user.click(screen.getByRole('button', { name: /confirm & sign in/i }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByTestId('who').textContent).toBe(USER.email);
    const verify = calls.find(c => c.path === '/api/auth/verify-otp')!;
    expect(verify.body).toMatchObject({ email: USER.email, code: '123456', trustDevice: true });
    expect(JSON.parse(localStorage.getItem('genesis_trusted_device')!)).toEqual({ email: USER.email, token: 'device.sig' });
  });

  it('skips the code step on a trusted device', async () => {
    localStorage.setItem('genesis_trusted_device', JSON.stringify({ email: USER.email, token: 'device.sig' }));
    const calls = stubApi({
      '/api/auth/request-otp': () => ({ json: { ok: true, trusted: true, token: 'session.sig', user: USER, isNewAccount: false } })
    });
    const user = userEvent.setup();
    renderAuth();
    await user.click(screen.getByRole('button', { name: 'Open sign in' }));
    await user.type(screen.getByLabelText('Registered Email Address'), USER.email);
    await user.type(screen.getByLabelText('Password'), 'Secret#123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByLabelText('6-Digit Email Code')).toBeNull();
    expect(calls.find(c => c.path === '/api/auth/request-otp')!.body.deviceToken).toBe('device.sig');
  });

  it('shows server errors as an alert', async () => {
    stubApi({ '/api/auth/request-otp': () => ({ status: 401, json: { error: 'Incorrect email or password.' } }) });
    const user = userEvent.setup();
    renderAuth();
    await user.click(screen.getByRole('button', { name: 'Open sign in' }));
    await user.type(screen.getByLabelText('Registered Email Address'), USER.email);
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Incorrect email or password.');
  });

  it('checks password strength and matching when registering', async () => {
    stubApi({});
    const user = userEvent.setup();
    renderAuth();
    await user.click(screen.getByRole('button', { name: 'Open sign in' }));
    await user.click(screen.getByRole('tab', { name: 'Register' }));
    await user.type(screen.getByLabelText('Password *'), 'weak');
    const rules = screen.getByRole('list', { name: 'Password requirements' });
    expect(rules.textContent).toContain('8+ characters(not met)');
    await user.type(screen.getByLabelText('Confirm Password *'), 'other');
    expect(screen.getByText("Passwords don't match.")).toBeTruthy();
    expect((screen.getByRole('button', { name: /send verification code/i }) as HTMLButtonElement).disabled).toBe(true);
  });
});
