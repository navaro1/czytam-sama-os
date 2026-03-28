// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { theme } from '@/theme';
import type { CurriculumCard } from '@/types';
import { CardType } from '@/types';
import { CardDisplay } from './Card';

function makeCard(overrides: Partial<CurriculumCard> = {}): CurriculumCard {
  return {
    id: 'test-card-1',
    zeszyt: 1,
    stage: 1,
    type: CardType.OpenSyllable,
    frontText: 'PA',
    position: 1,
    ...overrides,
  };
}

function renderCard(card: CurriculumCard, parentHint?: string): ReturnType<typeof render> {
  return render(
    <MantineProvider theme={theme}>
      <CardDisplay card={card} parentHint={parentHint} />
    </MantineProvider>,
  );
}

describe('CardDisplay', () => {
  describe('acceptance criteria', () => {
    it('AC1: open_syllable "PA" renders uppercase at 96px with parent hint', () => {
      renderCard(makeCard(), 'Powiedz głośno "PA"');
      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('PA');
      expect(heading).toHaveStyle({ fontSize: '96px' });
      expect(heading.className).toContain('cardText');
      expect(screen.getByText('Powiedz głośno "PA"')).toBeInTheDocument();
    });

    it('AC2: vowel "A" renders at 120px', () => {
      renderCard(makeCard({ type: CardType.Vowel, frontText: 'A' }));
      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('A');
      expect(heading).toHaveStyle({ fontSize: '120px' });
    });

    it('AC3: sentence "MAMA JE" renders at 44px', () => {
      renderCard(makeCard({ type: CardType.Sentence, frontText: 'MAMA JE' }));
      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('MAMA JE');
      expect(heading).toHaveStyle({ fontSize: '44px' });
    });
  });

  describe('component behavior', () => {
    it('renders card frontText', () => {
      renderCard(makeCard({ frontText: 'MA' }));
      expect(screen.getByText('MA')).toBeInTheDocument();
    });

    it('renders parent hint when provided', () => {
      renderCard(makeCard(), 'Hint text');
      expect(screen.getByText('Hint text')).toBeInTheDocument();
    });

    it('does not render hint element when hint is not provided', () => {
      const { container } = renderCard(makeCard());
      const hintElements = container.querySelectorAll('[class*="parentHint"]');
      expect(hintElements).toHaveLength(0);
    });

    it('does not render hint element when hint is undefined', () => {
      const { container } = renderCard(makeCard(), undefined);
      const hintElements = container.querySelectorAll('[class*="parentHint"]');
      expect(hintElements).toHaveLength(0);
    });

    it('applies theme textPrimary color to card text', () => {
      renderCard(makeCard());
      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveStyle({ color: '#1A1A2E' });
    });

    it('applies theme textHint color to parent hint', () => {
      renderCard(makeCard(), 'Some hint');
      const hint = screen.getByText('Some hint');
      expect(hint).toHaveStyle({ color: '#9E9E9E' });
    });

    it('applies theme fontFamily containing sans-serif', () => {
      renderCard(makeCard());
      const heading = screen.getByRole('heading', { level: 1 });
      const style = heading.getAttribute('style') ?? '';
      expect(style).toContain('sans-serif');
    });

    it('word type renders at 64px', () => {
      renderCard(makeCard({ type: CardType.Word, frontText: 'MAMA' }));
      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveStyle({ fontSize: '64px' });
    });

    it('global_word type renders at 64px', () => {
      renderCard(makeCard({ type: CardType.GlobalWord, frontText: 'KOT' }));
      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveStyle({ fontSize: '64px' });
    });

    it('card text has accessible heading role with aria-label', () => {
      renderCard(makeCard({ frontText: 'PA' }));
      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveAttribute('aria-label', 'PA');
    });
  });
});
