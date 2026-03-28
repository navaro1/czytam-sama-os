import { useState, useEffect, useCallback } from 'react';
import { Center, Loader, Text, Button, Stack, Progress } from '@mantine/core';
import { State } from 'ts-fsrs';
import type { AppRating, CurriculumCard } from '@/types';
import { SessionCardSource } from '@/types';
import { getCardById } from '@/data/curriculum';
import { getCardState, getUnlockedZeszyty, getSetting, addSticker, getCompletedSessions, getAllStickers } from '@/db';
import { setSoundEnabled } from '@/engine/audio';
import { initializeActiveScheduler } from '@/engine/fsrs';
import {
  loadSessionConfig,
  startSession,
  getCurrentCard,
  advanceSession,
  persistCardReview,
  endSession,
  isTimeLimitReached,
} from '@/engine/session';
import type { SessionState, SessionSummary, CompletedCard } from '@/engine/session';
import { computeStreak, checkMilestone } from '@/engine/streak';
import { TeachingCycleController } from '@/components/TeachingCycle';
import { SessionSummaryView } from '@/components/SessionSummary';

export { Page };

type PageStatus = 'loading' | 'active' | 'done' | 'error';

function Page(): React.JSX.Element {
  const [status, setStatus] = useState<PageStatus>('loading');
  const [sessionState, setSessionState] = useState<SessionState | null>(null);
  const [sessionSummary, setSessionSummary] = useState<SessionSummary | null>(null);
  const [completedCards, setCompletedCards] = useState<readonly CompletedCard[]>([]);
  const [currentCurriculumCard, setCurrentCurriculumCard] = useState<CurriculumCard | null>(null);
  const [currentFsrsState, setCurrentFsrsState] = useState<State>(State.New);
  const [unlockedZeszyty, setUnlockedZeszyty] = useState<readonly number[]>([1]);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [milestoneReached, setMilestoneReached] = useState<number | null>(null);
  const [stickerIndex, setStickerIndex] = useState(0);
  const [exiting, setExiting] = useState(false);

  const finishSession = useCallback(async (
    state: SessionState,
    now: Date,
    reason: 'completed' | 'time_limit' | 'manual_end',
  ): Promise<void> => {
    const summary = await endSession(state, now, reason);

    try {
      // Get existing stickers to determine index for the new one
      const existingStickers = await getAllStickers();
      setStickerIndex(existingStickers.length);

      // Award session sticker
      await addSticker(summary.sessionId, 'session');

      // Check for streak milestone
      const completedSessions = await getCompletedSessions();
      const streakData = computeStreak(completedSessions, now);
      if (streakData.currentStreak > 0) {
        const milestone = checkMilestone(streakData.currentStreak, existingStickers);
        if (milestone !== null) {
          await addSticker(summary.sessionId, `streak_${milestone}`);
          setMilestoneReached(milestone);
        }
      }
    } catch {
      // Sticker/streak DB error should not prevent summary screen
    }

    setSessionSummary(summary);
    setCompletedCards(state.completedCards);
    setStatus('done');
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function init(): Promise<void> {
      try {
        await initializeActiveScheduler();
        const config = await loadSessionConfig();
        const params = new URLSearchParams(window.location.search);
        const isReviewOnly = params.get('mode') === 'review';
        const sessionConfig = isReviewOnly
          ? { ...config, newCardsPerSession: 0 }
          : config;
        const now = new Date();
        const state = await startSession(sessionConfig, now);
        const unlocked = await getUnlockedZeszyty();

        const soundSetting = await getSetting('sound_effects_enabled');
        setSoundEnabled(soundSetting !== '0');
        const unlockedNums = unlocked.map((r) => r.zeszyt_number);

        if (cancelled) return;

        setUnlockedZeszyty(unlockedNums.length > 0 ? unlockedNums : [1]);
        setSessionState(state);

        // Find first card that still exists in curriculum (skip orphaned)
        let currentState = state;
        let card = getCurrentCard(currentState);
        while (card) {
          const loaded = await loadCurrentCard(card.curriculumCardId, card.source);
          if (loaded) break;
          currentState = advanceSession(currentState, 'tak');
          card = getCurrentCard(currentState);
        }
        if (!card) {
          await finishSession(currentState, now, 'completed');
          return;
        }
        setSessionState(currentState);
        setStatus('active');
      } catch (e) {
        if (cancelled) return;
        setErrorMessage(e instanceof Error ? e.message : 'Nieznany błąd');
        setStatus('error');
      }
    }

    void init();
    return () => { cancelled = true; };
  }, [finishSession]);

  async function loadCurrentCard(cardId: string, source: SessionCardSource): Promise<boolean> {
    const curriculum = getCardById(cardId);
    if (!curriculum) {
      // Card was removed from curriculum — skip it
      return false;
    }
    setCurrentCurriculumCard(curriculum);

    if (source === SessionCardSource.New) {
      setCurrentFsrsState(State.New);
    } else {
      const fsrsCard = await getCardState(cardId);
      setCurrentFsrsState(fsrsCard?.state ?? State.New);
    }
    return true;
  }

  const handleCardComplete = useCallback(async (rating: AppRating): Promise<void> => {
    if (!sessionState) return;

    const current = getCurrentCard(sessionState);
    if (!current) return;

    const now = new Date();

    await persistCardReview(sessionState.sessionId, current.curriculumCardId, rating, now);

    const nextState = advanceSession(sessionState, rating);
    setSessionState(nextState);

    if (isTimeLimitReached(nextState, now)) {
      await finishSession(nextState, now, 'time_limit');
      return;
    }

    // Skip any orphaned cards that are no longer in curriculum
    let currentNext = nextState;
    let nextCard = getCurrentCard(currentNext);
    while (nextCard) {
      const loaded = await loadCurrentCard(nextCard.curriculumCardId, nextCard.source);
      if (loaded) break;
      currentNext = advanceSession(currentNext, 'tak');
      nextCard = getCurrentCard(currentNext);
    }
    if (!nextCard) {
      await finishSession(currentNext, now, 'completed');
      return;
    }
    setSessionState(currentNext);
  }, [sessionState, finishSession]);

  if (status === 'loading') {
    return (
      <Center h="100vh">
        <Loader size="lg" />
      </Center>
    );
  }

  if (status === 'error') {
    return (
      <Center h="100vh">
        <Stack align="center" gap="md">
          <Text c="red" size="lg">{errorMessage}</Text>
          <Button onClick={() => { window.location.href = '/'; }}>
            Wróć
          </Button>
        </Stack>
      </Center>
    );
  }

  if (status === 'done' && sessionSummary) {
    return (
      <SessionSummaryView
        summary={sessionSummary}
        completedCards={completedCards}
        milestoneReached={milestoneReached}
        stickerIndex={stickerIndex}
        onDone={() => { window.location.href = '/'; }}
      />
    );
  }

  if (!currentCurriculumCard || !sessionState) {
    return (
      <Center h="100vh">
        <Loader size="lg" />
      </Center>
    );
  }

  const totalCards = sessionState.queue.length;
  const currentCard = sessionState.currentIndex + 1;
  const progressPercent = totalCards > 0
    ? Math.round((sessionState.currentIndex / totalCards) * 100)
    : 0;

  return (
    <>
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 101 }}>
        <div style={{ position: 'relative' }}>
          <Progress
            value={progressPercent}
            size="lg"
            color="accent-neutral"
            aria-label={`Postęp sesji: ${currentCard} z ${totalCards}`}
          />
          <Text
            size="xs"
            fw={700}
            c="#1A1A2E"
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              textShadow: '0 0 3px rgba(255,255,255,0.9)',
            }}
          >
            {currentCard} / {totalCards}
          </Text>
        </div>
      </div>
      <TeachingCycleController
        key={`${currentCurriculumCard.id}-${sessionState.currentIndex}`}
        card={currentCurriculumCard}
        fsrsState={currentFsrsState}
        unlockedZeszyty={unlockedZeszyty}
        onCardComplete={(rating) => void handleCardComplete(rating)}
        onExit={() => {
          if (exiting) return;
          setExiting(true);
          void finishSession(sessionState, new Date(), 'manual_end');
        }}
      />
    </>
  );
}
