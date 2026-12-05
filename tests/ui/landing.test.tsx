import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '../../src/context/ThemeContext';
import { AuthProvider } from '../../src/context/AuthContext';
import { VentureProvider } from '../../src/context/VentureContext';
import { AuthModal } from '../../src/components/auth/AuthModal';
import { PressLanding, runwayMonths } from '../../src/components/landing/PressLanding';

describe('Landing page', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ error: 'storage_unavailable' }), { status: 503 }))
    );
    // A visitor who asks for reduced motion: no smooth scrolling, the still print instead.
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false
    }));
  });

  it('asks a signed-out visitor to register before building a venture', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <AuthProvider>
          <VentureProvider>
            <PressLanding />
            <AuthModal />
          </VentureProvider>
        </AuthProvider>
      </ThemeProvider>
    );

    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Every great company starts somewhere.');
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(screen.getAllByRole('button', { name: 'Build your venture' })[0]);
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });

  it('works out runway month by month', () => {
    // ₹1,20,000 burning ₹30,000 a month with no revenue: four months.
    expect(runwayMonths(120000, 30000, 0, 0)).toBe(4);
    // Half a month's burn left over counts as half a month.
    expect(runwayMonths(45000, 30000, 0, 0)).toBe(1.5);
    // Nothing in the bank and losing money: under a month.
    expect(runwayMonths(0, 30000, 10000, 0)).toBe(0);
    // Revenue covers spend: the cash never runs out within the horizon.
    expect(runwayMonths(0, 30000, 30000, 0)).toBeNull();
    // Growing revenue stretches the runway.
    expect(runwayMonths(100000, 50000, 20000, 0.1)!).toBeGreaterThan(runwayMonths(100000, 50000, 20000, 0)!);
  });
});
