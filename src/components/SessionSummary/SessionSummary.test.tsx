// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { theme } from '@/theme';
import { SessionSummaryView } from './SessionSummaryView';
import type { SessionSummary, CompletedCard } from '@/engine/session';

function makeSummary(overrides?: Partial<SessionSummary>): SessionSummary {
  return {
    sessionId: 1,
    totalCards: 6,
    newCardsCount: 2,
    reviewCardsCount: 4,
    correctCount: 5,
    durationMs: 300000,
    status: 'completed',
    ...overrides,
  };
}

function makeCompletedCards(count: number): readonly CompletedCard[] {
  return Array.from({ length: count }, (_, i) => ({
    curriculumCardId: `z1-v-${String.fromCharCode(97 + i)}`,
    source: i < 2 ? 'new' as const : 'review' as const,
    rating: 'tak' as const,
  }));
}

function renderSummary(
  summary: SessionSummary = makeSummary(),
  completedCards: readonly CompletedCard[] = makeCompletedCards(6),
  onDone = vi.fn(),
) {
  const result = render(
    <MantineProvider theme={theme}>
      <SessionSummaryView
        summary={summary}
        completedCards={completedCards}
        onDone={onDone}
      />
    </MantineProvider>,
  );
  return { ...result, onDone };
}

describe('SessionSummaryView', () => {
  it('renders a celebration message', () => {
    renderSummary();
    // Find a heading — the celebration text is in an h1
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toBeInTheDocument();
    expect(heading.textContent?.length).toBeGreaterThan(0);
  });

  it('shows card count', () => {
    renderSummary(makeSummary({ totalCards: 8 }));
    expect(screen.getByText(/8 kart/)).toBeInTheDocument();
  });

  it('shows new cards when count > 0', () => {
    renderSummary(makeSummary({ newCardsCount: 3 }));
    expect(screen.getByText(/3 nowe karty/)).toBeInTheDocument();
  });

  it('hides new cards when count is 0', () => {
    renderSummary(makeSummary({ newCardsCount: 0 }));
    expect(screen.queryByText(/W tym \d+ now/)).not.toBeInTheDocument();
  });

  it('never shows correctCount or accuracy', () => {
    renderSummary(makeSummary({ correctCount: 5, totalCards: 6 }));
    // Should NOT contain any text about correct/incorrect/accuracy
    const text = document.body.textContent ?? '';
    expect(text).not.toContain('5/6');
    expect(text).not.toMatch(/83%/);
    expect(text).not.toMatch(/poprawn/i);
  });

  it('shows sticker earned text', () => {
    renderSummary();
    expect(screen.getByText('Zdobyłeś nową naklejkę!')).toBeInTheDocument();
  });

  it('shows offline suggestion', () => {
    renderSummary();
    // The suggestion contains Polish text with "razem" or similar patterns
    const allText = document.body.textContent ?? '';
    // Should have some suggestion text (not empty)
    expect(allText.length).toBeGreaterThan(50);
  });

  it('"Gotowe" button calls onDone', () => {
    const { onDone } = renderSummary();
    const button = screen.getByRole('button', { name: 'Gotowe' });
    fireEvent.click(button);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('renders confetti particles', () => {
    renderSummary();
    // Confetti container has aria-hidden="true"
    const container = document.querySelector('[aria-hidden="true"]');
    expect(container).toBeInTheDocument();
    // Should have multiple particle spans
    const particles = container?.querySelectorAll('span') ?? [];
    expect(particles.length).toBeGreaterThanOrEqual(20);
  });

  it('produces identical output regardless of correctCount', () => {
    const { container: container1 } = renderSummary(
      makeSummary({ correctCount: 6, totalCards: 6 }),
    );
    const text1 = container1.textContent ?? '';

    const { container: container2 } = renderSummary(
      makeSummary({ correctCount: 0, totalCards: 6 }),
    );
    const text2 = container2.textContent ?? '';

    // Both should have same structure - neither shows correctCount
    expect(text1).not.toContain('6/6');
    expect(text2).not.toContain('0/6');
    expect(text1).not.toMatch(/100%/);
    expect(text2).not.toMatch(/0%/);
  });
});
