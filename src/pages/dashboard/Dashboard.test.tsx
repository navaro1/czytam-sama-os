// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { theme } from '@/theme';
import { createEmptyCard, Rating, State } from 'ts-fsrs';

// Mock @/db to use server-side queries (no fetch)
vi.mock('@/db', async () => {
  return await import('@/db/test-server-bridge');
});

// Mock profiles module
vi.mock('@/engine/profiles', () => ({
  getActiveProfileId: () => null,
  getAllProfiles: async () => [],
}));

import { __setTestProfile, __teardown } from '@/db/test-server-bridge';
import { createSession, updateSession, recordReview } from '@/db';

const { Page } = await import('./+Page');

function renderDashboard() {
  return render(
    <MantineProvider theme={theme}>
      <Page />
    </MantineProvider>,
  );
}

describe('Dashboard Page', () => {
  beforeEach(() => {
    __setTestProfile(`test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  });

  afterEach(() => {
    __teardown();
  });

  it('renders title', async () => {
    renderDashboard();
    await waitFor(() => {
      expect(screen.getByText('Postępy i statystyki')).toBeInTheDocument();
    });
  });

  it('shows empty session state', async () => {
    renderDashboard();
    await waitFor(() => {
      expect(screen.getByText('Brak ukończonych sesji.')).toBeInTheDocument();
    });
  });

  it('shows session list with data', async () => {
    const sessionId = await createSession(new Date('2025-01-15T10:00:00Z'));
    await updateSession(sessionId, {
      endedAt: new Date('2025-01-15T10:05:00Z'),
      totalCards: 7,
      correctCount: 5,
      status: 'completed',
    });

    renderDashboard();
    await waitFor(() => {
      expect(screen.getByText('Historia sesji')).toBeInTheDocument();
    });
    // Session row should appear with card count
    await waitFor(() => {
      expect(screen.getByText('7')).toBeInTheDocument();
    });
  });

  it('shows empty difficult cards message', async () => {
    renderDashboard();
    await waitFor(() => {
      expect(screen.getByText('Brak trudnych kart — świetna robota!')).toBeInTheDocument();
    });
  });

  it('shows difficult cards with low stability data', async () => {
    // Create a card state with low stability by recording a review
    const sessionId = await createSession(new Date('2025-01-15T10:00:00Z'));
    const card = createEmptyCard(new Date('2025-01-15T10:00:00Z'));

    await recordReview({
      cardId: 'z1-v-a',
      updatedCard: {
        ...card,
        stability: 0.5,
        state: State.Learning,
        lapses: 3,
      },
      sessionId,
      rating: Rating.Again,
      stateBefore: State.New,
      stateAfter: State.Learning,
      dueBefore: new Date('2025-01-15T10:00:00Z'),
      stabilityBefore: 0,
      difficultyBefore: 5,
      elapsedDays: 0,
      scheduledDays: 0,
      reviewAt: new Date('2025-01-15T10:01:00Z'),
    });

    renderDashboard();
    await waitFor(() => {
      expect(screen.getByText('Trudne karty')).toBeInTheDocument();
    });
    // The card should show up since stability 0.5 < 2.0
    await waitFor(() => {
      expect(screen.getByText('A')).toBeInTheDocument();
    });
  });
});
