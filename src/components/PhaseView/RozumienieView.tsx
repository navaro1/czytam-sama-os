import { useState, useRef, useEffect } from 'react';
import type { RozumienieChoice } from '@/types';
import { getRandomFeedback } from '@/data/messages';
import { playCorrectSound, playIncorrectSound } from '@/engine/audio';
import { MiniSparkles } from './MiniSparkles';
import styles from './PhaseView.module.css';

export interface RozumienieViewProps {
  readonly choices: readonly RozumienieChoice[];
  readonly hint?: string;
  readonly onComplete: (wasCorrect: boolean) => void;
}

const CORRECT_DELAY_MS = 800;
const INCORRECT_DELAY_MS = 1200;

export function RozumienieView({ choices, hint, onComplete }: RozumienieViewProps): React.JSX.Element {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [resolved, setResolved] = useState(false);
  const [feedbackText, setFeedbackText] = useState<string | null>(null);
  const [feedbackCorrect, setFeedbackCorrect] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleSelect = (index: number): void => {
    if (resolved) return;

    const choice = choices[index];
    if (!choice) return;

    setSelectedIndex(index);
    setResolved(true);

    const wasCorrect = choice.isCorrect;
    const delay = wasCorrect ? CORRECT_DELAY_MS : INCORRECT_DELAY_MS;

    setFeedbackText(getRandomFeedback(wasCorrect ? 'correct' : 'incorrect'));
    setFeedbackCorrect(wasCorrect);

    if (wasCorrect) {
      playCorrectSound();
    } else {
      playIncorrectSound();
    }

    timerRef.current = setTimeout(() => {
      onComplete(wasCorrect);
    }, delay);
  };

  const getButtonClassName = (index: number): string => {
    const base = styles.choiceButton ?? '';
    if (selectedIndex === null) return base;

    const choice = choices[index];
    if (!choice) return base;

    if (index === selectedIndex && !choice.isCorrect) {
      return `${base} ${styles.choiceIncorrect ?? ''}`;
    }
    if (choice.isCorrect && resolved) {
      return `${base} ${styles.choiceCorrect ?? ''}`;
    }
    return base;
  };

  return (
    <div className={styles.phaseContainer}>
      <div className={styles.phaseIndicator}>Rozumienie</div>
      <div className={styles.choiceList}>
        {choices.map((choice, index) => (
          <button
            key={choice.cardId}
            className={getButtonClassName(index)}
            disabled={resolved}
            onClick={() => handleSelect(index)}
            type="button"
          >
            {choice.text}
          </button>
        ))}
      </div>
      {feedbackText !== null && (
        <div
          className={`${styles.feedbackText ?? ''} ${feedbackCorrect ? styles.feedbackCorrect ?? '' : styles.feedbackIncorrect ?? ''}`}
          role="status"
        >
          {feedbackCorrect && <MiniSparkles />}
          {feedbackText}
        </div>
      )}
      {hint && (
        <div className={styles.parentHint}>{hint}</div>
      )}
    </div>
  );
}
