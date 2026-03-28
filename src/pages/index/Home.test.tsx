// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { theme } from '@/theme';

// Mock @/db to use server-side queries (no fetch)
vi.mock('@/db', async () => {
  return await import('@/db/test-server-bridge');
});

// Mock profiles module since it uses fetch
const mockGetActiveProfileId = vi.fn<() => string | null>(() => 'test-profile');
const mockSetActiveProfileId = vi.fn();
vi.mock('@/engine/profiles', () => ({
  getActiveProfileId: (...args: unknown[]) => mockGetActiveProfileId(...(args as [])),
  setActiveProfileId: (...args: unknown[]) => mockSetActiveProfileId(...(args as [])),
  getAllProfiles: vi.fn(async () => [{ id: 'test-profile', name: 'Apolonia', createdAt: '2025-01-01' }]),
  createProfile: vi.fn(async () => ({ id: 'test-profile', name: 'Apolonia', createdAt: '2025-01-01' })),
}));

import { __setTestProfile, __teardown } from '@/db/test-server-bridge';
import { setSetting, upsertCardState } from '@/db';
import { initializeCard, rateCard } from '@/engine/fsrs';

// Must import Page after mocks are set up
const { Page } = await import('./+Page');

function renderHome() {
  return render(
    <MantineProvider theme={theme}>
      <Page />
    </MantineProvider>,
  );
}

async function setupReadyState(): Promise<void> {
  await setSetting('onboarding_completed', 'true');
  await setSetting('child_name', 'Apolonia');
}

async function insertDueCards(count: number): Promise<void> {
  const cardIds = ['z1-v-a', 'z1-v-u', 'z1-v-ó', 'z1-v-i', 'z1-v-e'];
  const pastDue = new Date(Date.now() - 60 * 60 * 1000);
  for (let i = 0; i < count && i < cardIds.length; i++) {
    const id = cardIds[i]!;
    const card = initializeCard(pastDue);
    const rated = rateCard(card, 'tak', pastDue);
    await upsertCardState(id, { ...rated.card, due: pastDue });
  }
}

describe('Home Page — session buttons', () => {
  beforeEach(() => {
    __setTestProfile(`test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    mockGetActiveProfileId.mockReturnValue('test-profile');
  });

  afterEach(() => {
    __teardown();
  });

  it('renders both "Ćwiczymy!" and "Powtarzamy" buttons', async () => {
    await setupReadyState();
    renderHome();
    await waitFor(() => {
      expect(screen.getByText('Ćwiczymy!')).toBeInTheDocument();
    });
    expect(screen.getByText('Powtarzamy')).toBeInTheDocument();
  });

  it('"Powtarzamy" is enabled when due cards exist', async () => {
    await setupReadyState();
    await insertDueCards(3);
    renderHome();
    await waitFor(() => {
      expect(screen.getByText('Powtarzamy')).toBeInTheDocument();
    });
    const btn = screen.getByText('Powtarzamy').closest('button')!;
    expect(btn.disabled).toBe(false);
  });

  it('"Powtarzamy" is disabled when no due cards exist', async () => {
    await setupReadyState();
    // No due cards inserted — only new cards available
    renderHome();
    await waitFor(() => {
      expect(screen.getByText('Powtarzamy')).toBeInTheDocument();
    });
    const btn = screen.getByText('Powtarzamy').closest('button')!;
    expect(btn.disabled).toBe(true);
  });

  it('"Ćwiczymy!" is enabled when only new cards available (no due cards)', async () => {
    await setupReadyState();
    // No due cards — but new cards exist in curriculum
    renderHome();
    await waitFor(() => {
      expect(screen.getByText('Ćwiczymy!')).toBeInTheDocument();
    });
    const btn = screen.getByText('Ćwiczymy!').closest('button')!;
    expect(btn.disabled).toBe(false);
  });

  it('"Ćwiczymy!" is enabled and "Powtarzamy" disabled when only new cards available', async () => {
    await setupReadyState();
    renderHome();
    await waitFor(() => {
      expect(screen.getByText('Ćwiczymy!')).toBeInTheDocument();
    });
    const cwiczymyBtn = screen.getByText('Ćwiczymy!').closest('button')!;
    const powtarzamyBtn = screen.getByText('Powtarzamy').closest('button')!;
    expect(cwiczymyBtn.disabled).toBe(false);
    expect(powtarzamyBtn.disabled).toBe(true);
  });

  it('both buttons enabled when due cards exist', async () => {
    await setupReadyState();
    await insertDueCards(3);
    renderHome();
    await waitFor(() => {
      expect(screen.getByText('Ćwiczymy!')).toBeInTheDocument();
    });
    const cwiczymyBtn = screen.getByText('Ćwiczymy!').closest('button')!;
    const powtarzamyBtn = screen.getByText('Powtarzamy').closest('button')!;
    expect(cwiczymyBtn.disabled).toBe(false);
    expect(powtarzamyBtn.disabled).toBe(false);
  });

  it('"Powtarzamy" button is clickable when due cards exist', async () => {
    await setupReadyState();
    await insertDueCards(3);

    renderHome();
    await waitFor(() => {
      const btn = screen.getByText('Powtarzamy').closest('button')!;
      expect(btn.disabled).toBe(false);
    });

    // Verify button has no pointer-events restriction
    const btn = screen.getByText('Powtarzamy').closest('button')!;
    expect(btn.style.pointerEvents).not.toBe('none');
  });
});
