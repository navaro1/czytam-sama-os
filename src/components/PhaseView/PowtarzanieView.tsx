import { Button } from '@mantine/core';
import type { CurriculumCard } from '@/types';
import { CardDisplay } from '@/components/Card';
import styles from './PhaseView.module.css';

export interface PowtarzanieViewProps {
  readonly card: CurriculumCard;
  readonly hint: string;
  readonly onContinue: () => void;
}

export function PowtarzanieView({ card, hint, onContinue }: PowtarzanieViewProps): React.JSX.Element {
  return (
    <div className={styles.phaseContainer}>
      <div className={styles.phaseIndicator}>Powtarzanie</div>
      <div
        className={styles.tapArea}
        role="button"
        aria-label="Dalej"
        tabIndex={0}
        onClick={onContinue}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onContinue();
        }}
      >
        <CardDisplay card={card} parentHint={hint} />
      </div>
      <Button
        color="neutral"
        size="lg"
        onClick={onContinue}
        style={{ minHeight: 48 }}
      >
        Dalej
      </Button>
    </div>
  );
}
