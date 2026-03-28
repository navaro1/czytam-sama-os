import { useState, useRef, useEffect } from 'react';
import { Button } from '@mantine/core';
import type { CurriculumCard, AppRating } from '@/types';
import { CardDisplay } from '@/components/Card';
import { getRandomFeedback } from '@/data/messages';
import { playCorrectSound, playIncorrectSound } from '@/engine/audio';
import { MiniSparkles } from './MiniSparkles';
import styles from './PhaseView.module.css';

export interface NazywanieViewProps {
  readonly card: CurriculumCard;
  readonly hint?: string;
  readonly onRate: (rating: AppRating) => void;
}

export function NazywanieView({ card, hint, onRate }: NazywanieViewProps): React.JSX.Element {
  const [ratingFeedback, setRatingFeedback] = useState<{ text: string; type: 'correct' | 'incorrect' } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    };
  }, []);

  const handleRate = (rating: AppRating): void => {
    if (ratingFeedback) return;

    const isCorrect = rating !== 'nie';
    const feedbackType = isCorrect ? 'correct' : 'incorrect';
    const text = getRandomFeedback(feedbackType);

    if (isCorrect) {
      void playCorrectSound();
    } else {
      void playIncorrectSound();
    }

    setRatingFeedback({ text, type: feedbackType });

    timerRef.current = setTimeout(() => {
      onRate(rating);
    }, 400);
  };

  const buttonsDisabled = ratingFeedback !== null;

  return (
    <div className={styles.phaseContainer}>
      <div className={styles.phaseIndicator}>Nazywanie</div>
      <CardDisplay card={card} parentHint={hint} />
      {ratingFeedback && (
        <div className={`${styles.feedbackText} ${ratingFeedback.type === 'correct' ? styles.feedbackCorrect : styles.feedbackIncorrect}`}>
          {ratingFeedback.type === 'correct' && <MiniSparkles />}
          {ratingFeedback.text}
        </div>
      )}
      <div className={styles.ratingRow}>
        <Button
          color="negative"
          size="md"
          onClick={() => handleRate('nie')}
          disabled={buttonsDisabled}
          style={{ minHeight: 48, minWidth: 80 }}
        >
          Nie
        </Button>
        <Button
          color="neutral"
          size="xl"
          onClick={() => handleRate('tak')}
          disabled={buttonsDisabled}
          style={{ minHeight: 56, minWidth: 120 }}
        >
          Tak
        </Button>
        <Button
          color="positive"
          size="md"
          onClick={() => handleRate('łatwe')}
          disabled={buttonsDisabled}
          style={{ minHeight: 48, minWidth: 80 }}
        >
          {'Łatwe!'}
        </Button>
      </div>
    </div>
  );
}
