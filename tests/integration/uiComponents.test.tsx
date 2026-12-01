import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DEMO_MATCHES } from '../../api/shared/demoData';
import { MatchCard } from '../../src/components/data-display/MatchCard';
import { DataModeBanner } from '../../src/components/feedback/StateViews';
import { usePreferencesStore } from '../../src/stores/usePreferencesStore';

describe('Sport-Specific MatchCard & Watchlist', () => {
  it('renders football, tennis, and cricket matches with sport-specific metrics', () => {
    const football = DEMO_MATCHES.find((m) => m.id === 'epl-ars-che-live')!;
    const tennis = DEMO_MATCHES.find((m) => m.id === 'atp-sin-alc-live')!;
    const cricket = DEMO_MATCHES.find((m) => m.id === 'cric-ind-aus-live')!;

    render(
      <MemoryRouter>
        <MatchCard match={football} dataMode="demo" />
        <MatchCard match={tennis} dataMode="demo" />
        <MatchCard match={cricket} dataMode="demo" />
      </MemoryRouter>
    );

    expect(screen.getByText('Arsenal FC')).toBeInTheDocument();
    expect(screen.getByText(/Surface: Red Clay/i)).toBeInTheDocument();
    expect(screen.getByText(/Australia need 67 runs/i)).toBeInTheDocument();
    // Must label demo active fixtures honestly rather than pretending live feed
    expect(screen.getAllByText(/IN PROGRESS \(DEMO\)/i).length).toBeGreaterThanOrEqual(1);
  });

  it('toggles saved matches in guest watchlist store', () => {
    const match = DEMO_MATCHES.find((m) => m.id === 'epl-liv-avl-upcoming')!;
    usePreferencesStore.setState({ savedMatches: [] });

    render(
      <MemoryRouter>
        <MatchCard match={match} dataMode="demo" />
      </MemoryRouter>
    );

    const starBtn = screen.getByRole('button', {
      name: /Save Liverpool FC vs Aston Villa to watchlist/i,
    });
    fireEvent.click(starBtn);
    expect(usePreferencesStore.getState().savedMatches).toContain(match.id);
  });

  it('renders DataModeBanner with explicit DEMO DATA label', () => {
    render(<DataModeBanner mode="demo" provider="Meridian Demo Dataset" />);
    expect(screen.getByText('DEMO DATA')).toBeInTheDocument();
  });
});
