import { useMemo, useEffect } from 'react';
import { Button, Center, Stack, Text, Title } from '@mantine/core';
import type { SessionSummary } from '@/engine/session';
import type { CompletedCard } from '@/engine/session';
import { SESSION_END, STREAK, getRandomFeedback, getStickerEmoji } from '@/data/messages';
import { generateOfflineSuggestion } from '@/engine/suggestion';
import { playCelebrationSound, playStickerSound } from '@/engine/audio';
import { Confetti } from './Confetti';
import styles from './SessionSummary.module.css';

export interface SessionSummaryViewProps {
  readonly summary: SessionSummary;
  readonly completedCards: readonly CompletedCard[];
  readonly milestoneReached?: number | null;
  readonly stickerIndex?: number;
  readonly onDone: () => void;
}

export function SessionSummaryView({
  summary,
  completedCards,
  milestoneReached,
  stickerIndex = 0,
  onDone,
}: SessionSummaryViewProps): React.JSX.Element {
  const celebration = useMemo(() => getRandomFeedback('session_end'), []);

  useEffect(() => {
    playCelebrationSound();
    const timer = setTimeout(() => { playStickerSound(); }, 1000);
    return () => { clearTimeout(timer); };
  }, []);

  const suggestion = useMemo(
    () => generateOfflineSuggestion(completedCards),
    [completedCards],
  );

  return (
    <>
      <Confetti />
      <Center h="100vh" className={styles['summaryContainer']}>
        <Stack align="center" gap="lg" p="md">
          <Title order={1} c="#1A1A2E" ta="center">
            {celebration}
          </Title>

          <Text size="xl" ta="center">
            {SESSION_END.cardCountTemplate(summary.totalCards)}
          </Text>

          {summary.newCardsCount > 0 && (
            <Text size="lg" c="dimmed" ta="center">
              {SESSION_END.newCardsTemplate(summary.newCardsCount)}
            </Text>
          )}

          <div className={styles['stickerBounce']} aria-label={SESSION_END.stickerEarned}>
            {getStickerEmoji(stickerIndex)}
          </div>
          <Text size="md" c="#FFD54F" fw={600} ta="center">
            {SESSION_END.stickerEarned}
          </Text>

          {milestoneReached && STREAK.milestones[milestoneReached] && (
            <Text size="lg" c="#4CAF50" fw={700} ta="center">
              {STREAK.milestones[milestoneReached]}
            </Text>
          )}

          <Text size="sm" c="dimmed" ta="center" maw={360}>
            {suggestion}
          </Text>

          <Button size="lg" color="neutral" onClick={onDone}>
            {SESSION_END.doneButton}
          </Button>
        </Stack>
      </Center>
    </>
  );
}
