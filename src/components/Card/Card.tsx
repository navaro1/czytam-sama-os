import { useMantineTheme } from '@mantine/core';
import type { CurriculumCard } from '@/types';
import { getCardFontSize } from './getCardFontSize';
import styles from './Card.module.css';

export interface CardDisplayProps {
  readonly card: CurriculumCard;
  readonly parentHint?: string;
}

export function CardDisplay({ card, parentHint }: CardDisplayProps): React.JSX.Element {
  const theme = useMantineTheme();
  const { fontSize, fontWeight } = getCardFontSize(card.type);

  return (
    <div className={styles.card}>
      <div
        className={styles.cardText}
        role="heading"
        aria-level={1}
        aria-label={card.frontText}
        style={{
          fontSize: `${String(fontSize)}px`,
          fontWeight,
          color: theme.other['textPrimary'] as string,
          fontFamily: theme.fontFamily,
        }}
      >
        {card.frontText}
      </div>
      {parentHint != null && (
        <div
          className={styles.parentHint}
          style={{ color: theme.other['textHint'] as string }}
        >
          {parentHint}
        </div>
      )}
    </div>
  );
}
