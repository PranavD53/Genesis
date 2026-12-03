import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider } from '../../src/context/AuthContext';
import { VentureProvider, useVenture } from '../../src/context/VentureContext';
import { useStageRouting } from '../../src/hooks/useStageRouting';
import { Toaster } from '../../src/components/common/Toaster';
import { toast } from '../../src/services/toast';
import { TransitionScreen } from '../../src/components/common/TransitionScreen';

const Harness: React.FC = () => {
  useStageRouting();
  const { currentStage, setStage, loadDemoVenture } = useVenture();
  return (
    <div>
      <span data-testid="stage">{currentStage}</span>
      <button onClick={() => setStage('input-1')}>start</button>
      <button onClick={loadDemoVenture}>demo</button>
      <button onClick={() => setStage('market')}>market</button>
    </div>
  );
};

function renderApp() {
  return render(
    <AuthProvider>
      <VentureProvider>
        <Harness />
      </VentureProvider>
    </AuthProvider>
  );
}

/** jsdom fires popstate asynchronously after history.back(). */
async function goBack() {
  await act(async () => {
    window.history.back();
    await new Promise(r => setTimeout(r, 50));
  });
}

describe('URL routing', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ error: 'storage_unavailable' }), { status: 503 }))
    );
  });

  it('puts each screen in the address bar and follows Back', async () => {
    const user = userEvent.setup();
    renderApp();
    await waitFor(() => expect(screen.getByTestId('stage').textContent).toBe('opening'));

    await user.click(screen.getByText('start'));
    expect(window.location.pathname).toBe('/start');

    await user.click(screen.getByText('demo'));
    await waitFor(() => expect(window.location.pathname).toBe('/venture/dna'));
    expect(new URLSearchParams(window.location.search).get('v')).toMatch(/^demo_/);
    expect(document.title).toContain('Blueprint & Validation');

    await user.click(screen.getByText('market'));
    expect(window.location.pathname).toBe('/venture/market');

    await goBack();
    expect(screen.getByTestId('stage').textContent).toBe('dna');
    await goBack();
    expect(screen.getByTestId('stage').textContent).toBe('input-1');
  });

  it('sends unknown paths to the landing page', async () => {
    window.history.replaceState(null, '', '/no/such/page');
    renderApp();
    await waitFor(() => expect(window.location.pathname).toBe('/'));
  });
});

describe('Toaster', () => {
  it('shows, announces and dismisses messages, with an action', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<Toaster />);
    act(() => {
      toast.error('Build failed', { action: { label: 'Retry', onClick: onRetry } });
    });
    expect(screen.getAllByText('Build failed').length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });
});

describe('TransitionScreen', () => {
  it('shows build progress and a working Cancel button while waiting', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(
      <TransitionScreen
        label="Building"
        waitWhile
        onComplete={() => undefined}
        steps={[
          { label: 'Step one', startsAt: 0 },
          { label: 'Step two', startsAt: 30 }
        ]}
        onCancel={onCancel}
      />
    );
    expect(screen.getByRole('status').getAttribute('aria-busy')).toBe('true');
    expect(screen.getByText('Step one')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
