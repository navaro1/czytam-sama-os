import { useState, useMemo } from 'react';
import { ActionIcon } from '@mantine/core';
import { IconX } from '@tabler/icons-react';
import type { State } from 'ts-fsrs';
import type { CurriculumCard, AppRating, TeachingPhase } from '@/types';
import { getPhasesForCard, getPowtarzanieHint, getRozumienieHint, getNazywanieHint } from '@/engine/phase';
import { generateChoices } from '@/engine/distractor';
import { CARD_STATE_LABELS } from '@/data/messages';
import { PowtarzanieView, RozumienieView, NazywanieView } from '@/components/PhaseView';

export interface TeachingCycleControllerProps {
  readonly card: CurriculumCard;
  readonly fsrsState: State;
  readonly unlockedZeszyty: readonly number[];
  readonly onCardComplete: (rating: AppRating) => void;
  readonly onExit?: () => void;
}

export function TeachingCycleController({
  card,
  fsrsState,
  unlockedZeszyty,
  onCardComplete,
  onExit,
}: TeachingCycleControllerProps): React.JSX.Element {
  const phases = useMemo(
    () => getPhasesForCard(fsrsState, card.type),
    [fsrsState, card.type],
  );

  const [currentPhaseIndex, setCurrentPhaseIndex] = useState(0);

  const choices = useMemo(() => {
    if (!phases.includes('rozumienie')) return [];
    return generateChoices(card, unlockedZeszyty);
  }, [card, unlockedZeszyty, phases]);

  const currentPhase: TeachingPhase | undefined = phases[currentPhaseIndex];

  const advancePhase = (): void => {
    setCurrentPhaseIndex((prev) => prev + 1);
  };

  const stateLabel = (
    <div style={{ position: 'fixed', top: 14, left: 14, zIndex: 100, fontSize: 12, color: '#9E9E9E', fontWeight: 500 }}>
      {CARD_STATE_LABELS[fsrsState as keyof typeof CARD_STATE_LABELS] ?? ''}
    </div>
  );

  const exitButton = onExit ? (
    <ActionIcon
      variant="subtle"
      color="gray"
      size="lg"
      onClick={onExit}
      aria-label="Zakończ sesję"
      style={{ position: 'fixed', top: 12, right: 12, zIndex: 100 }}
    >
      <IconX size={24} />
    </ActionIcon>
  ) : null;

  if (currentPhase === 'powtarzanie') {
    const hint = getPowtarzanieHint(card);
    return (
      <>
        {stateLabel}
        {exitButton}
        <PowtarzanieView
          card={card}
          hint={hint}
          onContinue={advancePhase}
        />
      </>
    );
  }

  if (currentPhase === 'rozumienie') {
    const hint = getRozumienieHint(card);
    return (
      <>
        {stateLabel}
        {exitButton}
        <RozumienieView
          choices={choices}
          hint={hint}
          onComplete={advancePhase}
        />
      </>
    );
  }

  const hint = getNazywanieHint(card);
  return (
    <>
      {stateLabel}
      {exitButton}
      <NazywanieView
        card={card}
        hint={hint}
        onRate={onCardComplete}
      />
    </>
  );
}
