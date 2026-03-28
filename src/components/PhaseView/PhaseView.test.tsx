// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { theme } from '@/theme';
import { CardType } from '@/types';
import type { CurriculumCard, RozumienieChoice } from '@/types';
import { CORRECT_FEEDBACK, INCORRECT_FEEDBACK } from '@/data/messages';
import { PowtarzanieView } from './PowtarzanieView';
import { RozumienieView } from './RozumienieView';
import { NazywanieView } from './NazywanieView';

vi.mock('@/engine/audio', () => ({
  playCorrectSound: vi.fn(),
  playIncorrectSound: vi.fn(),
}));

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

function wrap(ui: React.ReactElement): React.ReactElement {
  return <MantineProvider theme={theme}>{ui}</MantineProvider>;
}

describe('PowtarzanieView', () => {
  it('renders card text', () => {
    render(wrap(
      <PowtarzanieView card={makeCard()} hint="Some hint" onContinue={() => {}} />,
    ));
    expect(screen.getByText('PA')).toBeInTheDocument();
  });

  it('renders parent hint', () => {
    render(wrap(
      <PowtarzanieView card={makeCard()} hint="Powiedz głośno" onContinue={() => {}} />,
    ));
    expect(screen.getByText('Powiedz głośno')).toBeInTheDocument();
  });

  it('calls onContinue when Dalej button is clicked', () => {
    const onContinue = vi.fn();
    render(wrap(
      <PowtarzanieView card={makeCard()} hint="hint" onContinue={onContinue} />,
    ));
    fireEvent.click(screen.getByText('Dalej'));
    expect(onContinue).toHaveBeenCalledOnce();
  });

  it('calls onContinue when tap area is clicked', () => {
    const onContinue = vi.fn();
    const { container } = render(wrap(
      <PowtarzanieView card={makeCard()} hint="hint" onContinue={onContinue} />,
    ));
    const tapArea = container.querySelector('[class*="tapArea"]');
    expect(tapArea).not.toBeNull();
    fireEvent.click(tapArea as Element);
    expect(onContinue).toHaveBeenCalled();
  });
});

describe('RozumienieView', () => {
  const makeChoices = (correct: string, distractors: string[]): RozumienieChoice[] => [
    { cardId: 'correct', text: correct, isCorrect: true },
    ...distractors.map((text, i) => ({
      cardId: `distractor-${String(i)}`,
      text,
      isCorrect: false,
    })),
  ];

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders all choices', () => {
    const choices = makeChoices('PA', ['MA', 'LA']);
    render(wrap(<RozumienieView choices={choices} onComplete={() => {}} />));
    expect(screen.getByText('PA')).toBeInTheDocument();
    expect(screen.getByText('MA')).toBeInTheDocument();
    expect(screen.getByText('LA')).toBeInTheDocument();
  });

  it('correct tap calls onComplete(true) after delay', () => {
    const onComplete = vi.fn();
    const choices = makeChoices('PA', ['MA', 'LA']);
    render(wrap(<RozumienieView choices={choices} onComplete={onComplete} />));

    fireEvent.click(screen.getByText('PA'));
    expect(onComplete).not.toHaveBeenCalled();

    act(() => { vi.advanceTimersByTime(800); });
    expect(onComplete).toHaveBeenCalledWith(true);
  });

  it('wrong tap calls onComplete(false) after delay and shows correct', () => {
    const onComplete = vi.fn();
    const choices = makeChoices('PA', ['MA', 'LA']);
    render(wrap(<RozumienieView choices={choices} onComplete={onComplete} />));

    fireEvent.click(screen.getByText('MA'));
    expect(onComplete).not.toHaveBeenCalled();

    act(() => { vi.advanceTimersByTime(1200); });
    expect(onComplete).toHaveBeenCalledWith(false);
  });

  it('buttons are disabled after selection', () => {
    const choices = makeChoices('PA', ['MA']);
    render(wrap(<RozumienieView choices={choices} onComplete={() => {}} />));

    fireEvent.click(screen.getByText('PA'));
    const buttons = screen.getAllByRole('button');
    for (const btn of buttons) {
      expect(btn).toBeDisabled();
    }
  });

  it('handles single choice', () => {
    const choices: RozumienieChoice[] = [
      { cardId: 'only', text: 'PA', isCorrect: true },
    ];
    const onComplete = vi.fn();
    render(wrap(<RozumienieView choices={choices} onComplete={onComplete} />));

    fireEvent.click(screen.getByText('PA'));
    act(() => { vi.advanceTimersByTime(800); });
    expect(onComplete).toHaveBeenCalledWith(true);
  });

  it('shows feedback text after correct selection', () => {
    const choices = makeChoices('PA', ['MA', 'LA']);
    render(wrap(<RozumienieView choices={choices} onComplete={() => {}} />));

    fireEvent.click(screen.getByText('PA'));
    const feedback = screen.getByRole('status');
    expect(feedback).toBeInTheDocument();
    expect((CORRECT_FEEDBACK as readonly string[]).includes(feedback.textContent ?? '')).toBe(true);
  });

  it('shows feedback text after incorrect selection', () => {
    const choices = makeChoices('PA', ['MA', 'LA']);
    render(wrap(<RozumienieView choices={choices} onComplete={() => {}} />));

    fireEvent.click(screen.getByText('MA'));
    const feedback = screen.getByRole('status');
    expect(feedback).toBeInTheDocument();
    expect((INCORRECT_FEEDBACK as readonly string[]).includes(feedback.textContent ?? '')).toBe(true);
  });

  it('feedback text content is from the correct pool type', () => {
    const choices = makeChoices('PA', ['MA', 'LA']);
    const { unmount } = render(wrap(<RozumienieView choices={choices} onComplete={() => {}} />));

    fireEvent.click(screen.getByText('PA'));
    const correctFeedback = screen.getByRole('status').textContent ?? '';
    expect((CORRECT_FEEDBACK as readonly string[]).includes(correctFeedback)).toBe(true);
    expect((INCORRECT_FEEDBACK as readonly string[]).includes(correctFeedback)).toBe(false);
    unmount();
  });
});

describe('NazywanieView', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders card text', () => {
    render(wrap(<NazywanieView card={makeCard()} onRate={() => {}} />));
    expect(screen.getByText('PA')).toBeInTheDocument();
  });

  it('renders 3 rating buttons with correct labels', () => {
    render(wrap(<NazywanieView card={makeCard()} onRate={() => {}} />));
    expect(screen.getByText('Nie')).toBeInTheDocument();
    expect(screen.getByText('Tak')).toBeInTheDocument();
    expect(screen.getByText('Łatwe!')).toBeInTheDocument();
  });

  it('Nie button calls onRate with "nie" after delay', () => {
    const onRate = vi.fn();
    render(wrap(<NazywanieView card={makeCard()} onRate={onRate} />));
    fireEvent.click(screen.getByText('Nie'));
    expect(onRate).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(400); });
    expect(onRate).toHaveBeenCalledWith('nie');
  });

  it('Tak button calls onRate with "tak" after delay', () => {
    const onRate = vi.fn();
    render(wrap(<NazywanieView card={makeCard()} onRate={onRate} />));
    fireEvent.click(screen.getByText('Tak'));
    expect(onRate).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(400); });
    expect(onRate).toHaveBeenCalledWith('tak');
  });

  it('Łatwe! button calls onRate with "łatwe" after delay', () => {
    const onRate = vi.fn();
    render(wrap(<NazywanieView card={makeCard()} onRate={onRate} />));
    fireEvent.click(screen.getByText('Łatwe!'));
    expect(onRate).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(400); });
    expect(onRate).toHaveBeenCalledWith('łatwe');
  });

  it('shows feedback text after rating', () => {
    render(wrap(<NazywanieView card={makeCard()} onRate={() => {}} />));
    fireEvent.click(screen.getByText('Tak'));
    const allFeedback: readonly string[] = [...CORRECT_FEEDBACK, ...INCORRECT_FEEDBACK];
    const feedbackElements = screen.getAllByText((text) => allFeedback.includes(text));
    expect(feedbackElements.length).toBeGreaterThan(0);
  });

  it('disables buttons after rating', () => {
    render(wrap(<NazywanieView card={makeCard()} onRate={() => {}} />));
    fireEvent.click(screen.getByText('Tak'));
    const buttons = screen.getAllByRole('button');
    for (const btn of buttons) {
      expect(btn).toBeDisabled();
    }
  });
});
