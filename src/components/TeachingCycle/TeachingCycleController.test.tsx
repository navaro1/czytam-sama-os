// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { State } from 'ts-fsrs';
import { theme } from '@/theme';
import { CardType } from '@/types';
import type { CurriculumCard } from '@/types';
import { getCardsByZeszyt } from '@/data/curriculum';
import { TeachingCycleController } from './TeachingCycleController';

vi.mock('@/engine/audio', () => ({
  playCorrectSound: vi.fn(),
  playIncorrectSound: vi.fn(),
}));

function makeCard(overrides: Partial<CurriculumCard> = {}): CurriculumCard {
  return {
    id: 'z3-os-pa',
    zeszyt: 3,
    stage: 1,
    type: CardType.OpenSyllable,
    frontText: 'PA',
    position: 1,
    ...overrides,
  };
}

function wrap(ui: React.ReactElement): React.ReactElement {
  return <MantineProvider theme={theme}>{ui}</MantineProvider>;
}

const UNLOCKED = [1, 2, 3];

describe('TeachingCycleController', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('New card: Powtarzanie → Rozumienie → Nazywanie → onCardComplete', () => {
    const onCardComplete = vi.fn();
    render(wrap(
      <TeachingCycleController
        card={makeCard()}
        fsrsState={State.New}
        unlockedZeszyty={UNLOCKED}
        onCardComplete={onCardComplete}
      />,
    ));

    // Phase 1: Powtarzanie
    expect(screen.getByText('Powtarzanie')).toBeInTheDocument();
    expect(screen.getByText('PA')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Dalej'));

    // Phase 2: Rozumienie
    expect(screen.getByText('Rozumienie')).toBeInTheDocument();
    // Find and click the correct answer (PA)
    fireEvent.click(screen.getByText('PA'));
    act(() => { vi.advanceTimersByTime(800); });

    // Phase 3: Nazywanie
    expect(screen.getByText('Nazywanie')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Tak'));
    act(() => { vi.advanceTimersByTime(400); });
    expect(onCardComplete).toHaveBeenCalledWith('tak');
  });

  it('Learning card: starts at Rozumienie', () => {
    render(wrap(
      <TeachingCycleController
        card={makeCard()}
        fsrsState={State.Learning}
        unlockedZeszyty={UNLOCKED}
        onCardComplete={() => {}}
      />,
    ));

    expect(screen.getByText('Rozumienie')).toBeInTheDocument();
    expect(screen.queryByText('Powtarzanie')).not.toBeInTheDocument();
  });

  it('Review card: starts and ends at Nazywanie', () => {
    const onCardComplete = vi.fn();
    render(wrap(
      <TeachingCycleController
        card={makeCard()}
        fsrsState={State.Review}
        unlockedZeszyty={UNLOCKED}
        onCardComplete={onCardComplete}
      />,
    ));

    expect(screen.getByText('Nazywanie')).toBeInTheDocument();
    expect(screen.queryByText('Powtarzanie')).not.toBeInTheDocument();
    expect(screen.queryByText('Rozumienie')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Tak'));
    act(() => { vi.advanceTimersByTime(400); });
    expect(onCardComplete).toHaveBeenCalledWith('tak');
  });

  it('Relearning card: Powtarzanie → Nazywanie (no Rozumienie)', () => {
    render(wrap(
      <TeachingCycleController
        card={makeCard()}
        fsrsState={State.Relearning}
        unlockedZeszyty={UNLOCKED}
        onCardComplete={() => {}}
      />,
    ));

    // Phase 1: Powtarzanie
    expect(screen.getByText('Powtarzanie')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Dalej'));

    // Phase 2: Nazywanie (skipped Rozumienie)
    expect(screen.getByText('Nazywanie')).toBeInTheDocument();
  });

  it('Sentence + New: Powtarzanie → Nazywanie (skips Rozumienie)', () => {
    render(wrap(
      <TeachingCycleController
        card={makeCard({ type: CardType.Sentence, frontText: 'MAMA JE' })}
        fsrsState={State.New}
        unlockedZeszyty={UNLOCKED}
        onCardComplete={() => {}}
      />,
    ));

    expect(screen.getByText('Powtarzanie')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Dalej'));

    expect(screen.getByText('Nazywanie')).toBeInTheDocument();
  });

  it('rating "łatwe" propagates correctly', () => {
    const onCardComplete = vi.fn();
    render(wrap(
      <TeachingCycleController
        card={makeCard()}
        fsrsState={State.Review}
        unlockedZeszyty={UNLOCKED}
        onCardComplete={onCardComplete}
      />,
    ));

    fireEvent.click(screen.getByText('Łatwe!'));
    act(() => { vi.advanceTimersByTime(400); });
    expect(onCardComplete).toHaveBeenCalledWith('łatwe');
  });

  it('rating "nie" propagates correctly', () => {
    const onCardComplete = vi.fn();
    render(wrap(
      <TeachingCycleController
        card={makeCard()}
        fsrsState={State.Review}
        unlockedZeszyty={UNLOCKED}
        onCardComplete={onCardComplete}
      />,
    ));

    fireEvent.click(screen.getByText('Nie'));
    act(() => { vi.advanceTimersByTime(400); });
    expect(onCardComplete).toHaveBeenCalledWith('nie');
  });

  it('phase indicator shows current phase name', () => {
    render(wrap(
      <TeachingCycleController
        card={makeCard()}
        fsrsState={State.New}
        unlockedZeszyty={UNLOCKED}
        onCardComplete={() => {}}
      />,
    ));

    expect(screen.getByText('Powtarzanie')).toBeInTheDocument();
  });

  describe('Phase 2 card types', () => {
    function findCardOfType(type: CardType, zeszyty: number[]): CurriculumCard {
      for (const z of zeszyty) {
        const card = getCardsByZeszyt(z).find((c) => c.type === type);
        if (card) return card;
      }
      throw new Error(`No card of type ${type} in zeszyty ${zeszyty.join(',')}`);
    }

    it('closed_syllable + New: Powtarzanie → Rozumienie → Nazywanie', () => {
      const card = findCardOfType(CardType.ClosedSyllable, [9]);
      const onCardComplete = vi.fn();
      render(wrap(
        <TeachingCycleController
          card={card}
          fsrsState={State.New}
          unlockedZeszyty={[1, 2, 3, 4, 5, 6, 7, 8, 9]}
          onCardComplete={onCardComplete}
        />,
      ));

      expect(screen.getByText('Powtarzanie')).toBeInTheDocument();
      expect(screen.getByText(card.frontText)).toBeInTheDocument();
      fireEvent.click(screen.getByText('Dalej'));

      expect(screen.getByText('Rozumienie')).toBeInTheDocument();
      fireEvent.click(screen.getByText(card.frontText));
      act(() => { vi.advanceTimersByTime(800); });

      expect(screen.getByText('Nazywanie')).toBeInTheDocument();
      fireEvent.click(screen.getByText('Tak'));
      act(() => { vi.advanceTimersByTime(400); });
      expect(onCardComplete).toHaveBeenCalledWith('tak');
    });

    it('digraph_syllable + Learning: Rozumienie → Nazywanie', () => {
      const card = findCardOfType(CardType.DigraphSyllable, [10, 11, 12, 13]);
      render(wrap(
        <TeachingCycleController
          card={card}
          fsrsState={State.Learning}
          unlockedZeszyty={[10, 11, 12, 13]}
          onCardComplete={() => {}}
        />,
      ));

      expect(screen.getByText('Rozumienie')).toBeInTheDocument();
      expect(screen.queryByText('Powtarzanie')).not.toBeInTheDocument();
      fireEvent.click(screen.getByText(card.frontText));
      act(() => { vi.advanceTimersByTime(800); });

      expect(screen.getByText('Nazywanie')).toBeInTheDocument();
    });

    it('soft_consonant + Review: Nazywanie only', () => {
      const card = findCardOfType(CardType.SoftConsonant, [14, 15, 16]);
      const onCardComplete = vi.fn();
      render(wrap(
        <TeachingCycleController
          card={card}
          fsrsState={State.Review}
          unlockedZeszyty={[14, 15, 16]}
          onCardComplete={onCardComplete}
        />,
      ));

      expect(screen.getByText('Nazywanie')).toBeInTheDocument();
      expect(screen.queryByText('Powtarzanie')).not.toBeInTheDocument();
      expect(screen.queryByText('Rozumienie')).not.toBeInTheDocument();

      fireEvent.click(screen.getByText('Tak'));
      act(() => { vi.advanceTimersByTime(400); });
      expect(onCardComplete).toHaveBeenCalledWith('tak');
    });

    it('nasal_vowel + Relearning: Powtarzanie → Nazywanie', () => {
      const card = findCardOfType(CardType.NasalVowel, [17]);
      render(wrap(
        <TeachingCycleController
          card={card}
          fsrsState={State.Relearning}
          unlockedZeszyty={[17]}
          onCardComplete={() => {}}
        />,
      ));

      expect(screen.getByText('Powtarzanie')).toBeInTheDocument();
      fireEvent.click(screen.getByText('Dalej'));

      expect(screen.getByText('Nazywanie')).toBeInTheDocument();
      expect(screen.queryByText('Rozumienie')).not.toBeInTheDocument();
    });

    it('sentence (Z18) + New: Powtarzanie → Nazywanie (skip Rozumienie)', () => {
      const card = findCardOfType(CardType.Sentence, [9, 18]);
      render(wrap(
        <TeachingCycleController
          card={card}
          fsrsState={State.New}
          unlockedZeszyty={[9, 18]}
          onCardComplete={() => {}}
        />,
      ));

      expect(screen.getByText('Powtarzanie')).toBeInTheDocument();
      fireEvent.click(screen.getByText('Dalej'));

      expect(screen.getByText('Nazywanie')).toBeInTheDocument();
      expect(screen.queryByText('Rozumienie')).not.toBeInTheDocument();
    });
  });
});
