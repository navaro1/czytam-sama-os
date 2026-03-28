// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { theme } from '@/theme';
import { ProfilePicker } from './ProfilePicker';
import type { UserProfile } from '@/types';

function makeProfiles(names: readonly string[]): readonly UserProfile[] {
  return names.map((name, i) => ({
    id: `profile-${i}`,
    name,
    createdAt: new Date().toISOString(),
  }));
}

function renderPicker(
  profiles: readonly UserProfile[] = makeProfiles(['Ola', 'Marek']),
  onSelect = vi.fn(),
  onCreateProfile = vi.fn(),
) {
  const result = render(
    <MantineProvider theme={theme}>
      <ProfilePicker
        profiles={profiles}
        onSelect={onSelect}
        onCreateProfile={onCreateProfile}
      />
    </MantineProvider>,
  );
  return { ...result, onSelect, onCreateProfile };
}

describe('ProfilePicker', () => {
  it('renders profile cards for each profile', () => {
    renderPicker(makeProfiles(['Ola', 'Marek']));
    expect(screen.getByLabelText('Ola')).toBeInTheDocument();
    expect(screen.getByLabelText('Marek')).toBeInTheDocument();
  });

  it('calls onSelect when a profile card is clicked', () => {
    const { onSelect } = renderPicker();
    fireEvent.click(screen.getByLabelText('Ola'));
    expect(onSelect).toHaveBeenCalledWith('profile-0');
  });

  it('shows add profile button', () => {
    renderPicker();
    expect(screen.getByLabelText('Dodaj profil')).toBeInTheDocument();
  });

  it('shows picker title', () => {
    renderPicker();
    expect(screen.getByText('Kto czyta?')).toBeInTheDocument();
  });

  it('shows create dialog when no profiles exist', () => {
    renderPicker([]);
    // Should show create dialog directly (nameLabel visible)
    expect(screen.getByText('Imię')).toBeInTheDocument();
    expect(screen.getByText('Utwórz')).toBeInTheDocument();
  });

  it('calls onCreateProfile from create dialog', () => {
    const { onCreateProfile } = renderPicker([]);
    const input = screen.getByPlaceholderText('Wpisz imię...');
    fireEvent.change(input, { target: { value: 'Kasia' } });
    fireEvent.click(screen.getByText('Utwórz'));
    expect(onCreateProfile).toHaveBeenCalledWith('Kasia');
  });
});
