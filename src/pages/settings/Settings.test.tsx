// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { theme } from '@/theme';

// Mock @/db to use server-side queries (no fetch)
vi.mock('@/db', async () => {
  return await import('@/db/test-server-bridge');
});

// Mock profiles module since it uses fetch (not available in tests)
const mockGetActiveProfileId = vi.fn<() => string | null>(() => null);
const mockGetAllProfiles = vi.fn(async () => [] as Array<{ id: string; name: string; createdAt: string }>);
vi.mock('@/engine/profiles', () => ({
  getActiveProfileId: (...args: unknown[]) => mockGetActiveProfileId(...(args as [])),
  getAllProfiles: (...args: unknown[]) => mockGetAllProfiles(...(args as [])),
  clearActiveProfileId: vi.fn(),
  deleteProfile: vi.fn(async () => {}),
}));

import { __setTestProfile, __teardown } from '@/db/test-server-bridge';
import { setSetting } from '@/db';

// Must import Page after mocks are set up
const { Page } = await import('./+Page');

function renderSettings() {
  return render(
    <MantineProvider theme={theme}>
      <Page />
    </MantineProvider>,
  );
}

describe('Settings Page', () => {
  beforeEach(() => {
    __setTestProfile(`test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  });

  afterEach(() => {
    __teardown();
  });

  it('renders title', async () => {
    renderSettings();
    await waitFor(() => {
      expect(screen.getByText('Ustawienia')).toBeInTheDocument();
    });
  });

  it('renders all form controls', async () => {
    renderSettings();
    await waitFor(() => {
      expect(screen.getByLabelText('Imię dziecka')).toBeInTheDocument();
    });
    expect(screen.getByLabelText('Nowe karty na sesję')).toBeInTheDocument();
    expect(screen.getByLabelText('Maks. kart na sesję')).toBeInTheDocument();
    expect(screen.getByLabelText('Czas sesji (minuty)')).toBeInTheDocument();
    expect(screen.getByLabelText('Efekty dźwiękowe')).toBeInTheDocument();
  });

  it('loads settings from DB', async () => {
    await setSetting('child_name', 'Kasia');
    renderSettings();
    await waitFor(() => {
      const input = screen.getByLabelText('Imię dziecka') as HTMLInputElement;
      expect(input.value).toBe('Kasia');
    });
  });

  it('renders back button', async () => {
    renderSettings();
    await waitFor(() => {
      expect(screen.getByText('Wróć')).toBeInTheDocument();
    });
  });

  it('renders reset onboarding button', async () => {
    renderSettings();
    await waitFor(() => {
      expect(screen.getByText('Powtórz samouczek')).toBeInTheDocument();
    });
  });

  it('shows confirmation when reset onboarding clicked', async () => {
    renderSettings();
    await waitFor(() => {
      expect(screen.getByText('Powtórz samouczek')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Powtórz samouczek'));
    expect(
      screen.getByText('Na pewno chcesz powtórzyć samouczek?'),
    ).toBeInTheDocument();
  });

  it('renders dashboard link', async () => {
    renderSettings();
    await waitFor(() => {
      expect(screen.getByText('Postępy i statystyki')).toBeInTheDocument();
    });
  });

  it('renders garden theme selector', async () => {
    renderSettings();
    await waitFor(() => {
      expect(screen.getByText('Motyw ogrodu')).toBeInTheDocument();
    });
    expect(screen.getByText('Jednorożec')).toBeInTheDocument();
    expect(screen.getByText('Baletnica')).toBeInTheDocument();
  });

  it('renders sticker section', async () => {
    renderSettings();
    await waitFor(() => {
      expect(screen.getByText('Naklejki')).toBeInTheDocument();
    });
    expect(screen.getByText('Zebrane naklejki: 0')).toBeInTheDocument();
    expect(screen.getByText('Wyzeruj naklejki')).toBeInTheDocument();
  });

  it('renders zeszyt management list', async () => {
    renderSettings();
    await waitFor(() => {
      expect(screen.getByText('Zarządzanie zeszytami')).toBeInTheDocument();
    });
    expect(screen.getByText('Zeszyt 1')).toBeInTheDocument();
    expect(screen.getByText('Zeszyt 18')).toBeInTheDocument();
  });

  it('renders delete profile button when profile is active', async () => {
    mockGetActiveProfileId.mockReturnValue('test-id');
    mockGetAllProfiles.mockResolvedValue([
      { id: 'test-id', name: 'Kasia', createdAt: '2025-01-01' },
    ]);
    renderSettings();
    await waitFor(() => {
      expect(screen.getByText('Usuń profil')).toBeInTheDocument();
    });
  });

  it('shows delete confirmation on click', async () => {
    mockGetActiveProfileId.mockReturnValue('test-id');
    mockGetAllProfiles.mockResolvedValue([
      { id: 'test-id', name: 'Kasia', createdAt: '2025-01-01' },
    ]);
    renderSettings();
    await waitFor(() => {
      expect(screen.getByText('Usuń profil')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Usuń profil'));
    expect(
      screen.getByText(
        'Na pewno chcesz usunąć ten profil? Wszystkie dane nauki zostaną utracone.',
      ),
    ).toBeInTheDocument();
  });
});
