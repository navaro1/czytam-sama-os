// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { theme } from '@/theme';
import { NavigationBar } from './NavigationBar';

function renderNav(onSettingsUnlock = vi.fn()): ReturnType<typeof render> & { onSettingsUnlock: ReturnType<typeof vi.fn> } {
  const result = render(
    <MantineProvider theme={theme}>
      <NavigationBar onSettingsUnlock={onSettingsUnlock} />
    </MantineProvider>,
  );
  return { ...result, onSettingsUnlock };
}

describe('NavigationBar', () => {
  it('renders garden icon with correct href', () => {
    renderNav();
    const garden = screen.getByLabelText('Ogród');
    expect(garden).toBeInTheDocument();
    expect(garden.closest('a')).toHaveAttribute('href', '/garden');
  });

  it('renders stickers icon with correct href', () => {
    renderNav();
    const stickers = screen.getByLabelText('Naklejki');
    expect(stickers).toBeInTheDocument();
    expect(stickers.closest('a')).toHaveAttribute('href', '/stickers');
  });

  it('renders settings icon without href', () => {
    renderNav();
    const settings = screen.getByLabelText('Ustawienia');
    expect(settings).toBeInTheDocument();
    expect(settings.tagName.toLowerCase()).not.toBe('a');
  });

  it('does not trigger settings on short press', () => {
    vi.useFakeTimers();
    const { onSettingsUnlock } = renderNav();
    const settings = screen.getByLabelText('Ustawienia');

    fireEvent.mouseDown(settings);
    act(() => { vi.advanceTimersByTime(1000); });
    fireEvent.mouseUp(settings);

    expect(onSettingsUnlock).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('triggers settings callback on long press (3000ms)', () => {
    vi.useFakeTimers();
    const { onSettingsUnlock } = renderNav();
    const settings = screen.getByLabelText('Ustawienia');

    fireEvent.mouseDown(settings);
    act(() => { vi.advanceTimersByTime(3000); });

    expect(onSettingsUnlock).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });

  it('renders exactly 3 icon buttons', () => {
    renderNav();
    const buttons = screen.getAllByRole('button');
    const links = screen.getAllByRole('link');
    // 2 links (garden, stickers) + 1 button (settings)
    expect(links).toHaveLength(2);
    expect(buttons).toHaveLength(1);
  });
});
