import { useState, useEffect, useCallback } from 'react';
import { Button, Center, Group, Loader, Paper, Stack, Text, Title } from '@mantine/core';
import { IconCircleCheck, IconCircle } from '@tabler/icons-react';
import {
  getSetting,
  setSetting,
  getDueCardStates,
  getAllSeenCardIds,
  getUnlockedZeszyty,
  unlockZeszyt,
  switchProfile,
  getCompletedSessions,
} from '@/db';
import { getNextNewCard } from '@/data/curriculum';
import { getHomeScreenStatus, computeDailyProgress } from '@/engine/home';
import type { DailyProgress } from '@/engine/home';
import { formatGreeting, PROGRESSION, DAILY_PROGRESS, pluralizeDays } from '@/data/messages';
import { computeStreak } from '@/engine/streak';
import { checkProgressionSuggestion } from '@/engine/progression';
import type { ProgressionSuggestion } from '@/engine/progression';
import {
  getAllProfiles,
  getActiveProfileId,
  setActiveProfileId,
  createProfile,
} from '@/engine/profiles';
import { OnboardingFlow } from '@/components/Onboarding';
import { NavigationBar } from '@/components/Navigation';
import { ProfilePicker } from '@/components/ProfilePicker';
import type { UserProfile } from '@/types';
import homeStyles from './Home.module.css';

export { Page };

type PagePhase = 'loading' | 'profile_picker' | 'onboarding' | 'ready';

interface HomeData {
  readonly greeting: string;
  readonly statusText: string;
  readonly canStartSession: boolean;
  readonly hasNewCards: boolean;
  readonly dueCardCount: number;
  readonly progressionSuggestion: ProgressionSuggestion | null;
  readonly streak: number;
  readonly dailyProgress: DailyProgress;
}

function Page(): React.JSX.Element {
  const [phase, setPhase] = useState<PagePhase>('loading');
  const [homeData, setHomeData] = useState<HomeData | null>(null);
  const [profiles, setProfiles] = useState<readonly UserProfile[]>([]);

  const loadHomeData = useCallback(async (): Promise<HomeData> => {
    const childName = await getSetting('child_name') ?? '';
    const now = new Date();
    const dueCards = await getDueCardStates(now);
    const seenIds = await getAllSeenCardIds();
    const unlocked = await getUnlockedZeszyty();
    const unlockedNums = unlocked.map((r) => r.zeszyt_number);
    const nextNew = getNextNewCard(unlockedNums.length > 0 ? unlockedNums : [1], seenIds);

    const { statusText, canStartSession } = getHomeScreenStatus({
      dueCardCount: dueCards.length,
      hasNewCards: nextNew !== undefined,
    });

    const progressionSuggestion = await checkProgressionSuggestion(childName);

    const completedSessions = await getCompletedSessions();
    const streakData = computeStreak(completedSessions, now);
    const dailyProgress = computeDailyProgress(completedSessions, now);

    return {
      greeting: formatGreeting(childName),
      statusText,
      canStartSession,
      hasNewCards: nextNew !== undefined,
      dueCardCount: dueCards.length,
      progressionSuggestion,
      streak: streakData.currentStreak,
      dailyProgress,
    };
  }, []);

  const goToOnboardingOrHome = useCallback(async (): Promise<void> => {
    const onboardingDone = await getSetting('onboarding_completed');
    if (onboardingDone !== 'true') {
      setPhase('onboarding');
      return;
    }
    const data = await loadHomeData();
    setHomeData(data);
    setPhase('ready');
  }, [loadHomeData]);

  useEffect(() => {
    let cancelled = false;

    async function init(): Promise<void> {
      const existingProfiles = await getAllProfiles();
      const activeId = getActiveProfileId();

      // Force profile picker when navigated with ?pick=1
      const forcePickParam = new URLSearchParams(window.location.search).get('pick');
      if (forcePickParam === '1' && existingProfiles.length > 0) {
        if (cancelled) return;
        setProfiles(existingProfiles);
        setPhase('profile_picker');
        return;
      }

      // No profiles at all — show profile picker (forces create)
      if (existingProfiles.length === 0) {
        if (cancelled) return;
        setProfiles([]);
        setPhase('profile_picker');
        return;
      }

      // Single profile — auto-select
      if (existingProfiles.length === 1) {
        const profile = existingProfiles[0];
        if (profile) {
          setActiveProfileId(profile.id);
          await switchProfile(profile.id);

          if (cancelled) return;
          setProfiles(existingProfiles);
          await goToOnboardingOrHome();
          return;
        }
      }

      // Multiple profiles — check for active
      if (activeId) {
        const activeExists = existingProfiles.some((p) => p.id === activeId);
        if (activeExists) {
          await switchProfile(activeId);

          if (cancelled) return;
          setProfiles(existingProfiles);
          await goToOnboardingOrHome();
          return;
        }
      }

      // Multiple profiles, no active — show picker
      if (cancelled) return;
      setProfiles(existingProfiles);
      setPhase('profile_picker');
    }

    void init();
    return () => { cancelled = true; };
  }, [goToOnboardingOrHome]);

  const handleProfileSelect = useCallback(async (profileId: string): Promise<void> => {
    setActiveProfileId(profileId);
    await switchProfile(profileId);
    await goToOnboardingOrHome();
  }, [goToOnboardingOrHome]);

  const handleCreateProfile = useCallback(async (name: string): Promise<void> => {
    const profile = await createProfile(name);
    const updated = await getAllProfiles();
    setProfiles(updated);
    setActiveProfileId(profile.id);
    await switchProfile(profile.id);
    await goToOnboardingOrHome();
  }, [goToOnboardingOrHome]);

  const handleOnboardingComplete = useCallback(async (childName: string): Promise<void> => {
    await setSetting('child_name', childName);
    await setSetting('onboarding_completed', 'true');

    const data = await loadHomeData();
    setHomeData(data);
    setPhase('ready');
  }, [loadHomeData]);

  const handleUnlockZeszyt = useCallback(async (zeszytNumber: number): Promise<void> => {
    await unlockZeszyt(zeszytNumber, new Date());
    const data = await loadHomeData();
    setHomeData(data);
  }, [loadHomeData]);

  const handleSettingsUnlock = useCallback((): void => {
    window.location.href = '/settings';
  }, []);

  if (phase === 'loading') {
    return (
      <Center h="100vh">
        <Loader size="lg" />
      </Center>
    );
  }

  if (phase === 'profile_picker') {
    return (
      <ProfilePicker
        profiles={profiles}
        onSelect={(id) => void handleProfileSelect(id)}
        onCreateProfile={(name) => void handleCreateProfile(name)}
      />
    );
  }

  if (phase === 'onboarding') {
    return <OnboardingFlow onComplete={(name) => void handleOnboardingComplete(name)} />;
  }

  return (
    <Center h="100vh">
      <Stack align="center" gap="xl">
        <Title order={1} c="#1A1A2E">
          {homeData?.greeting ?? 'sama-czytam'}
        </Title>

        <Button
          size="xl"
          color="neutral"
          disabled={!homeData?.canStartSession}
          className={homeData?.canStartSession ? homeStyles.startButton : undefined}
          onClick={() => {
            if (!homeData?.canStartSession) return;
            window.location.href = '/session';
          }}
          style={!homeData?.canStartSession ? { pointerEvents: 'none', opacity: 0.5 } : undefined}
        >
          Ćwiczymy!
        </Button>

        <Button
          size="lg"
          variant="outline"
          color="accent-neutral"
          disabled={!homeData || homeData.dueCardCount === 0}
          onClick={() => {
            if (!homeData || homeData.dueCardCount === 0) return;
            window.location.href = '/session?mode=review';
          }}
          style={!homeData || homeData.dueCardCount === 0 ? { pointerEvents: 'none', opacity: 0.5 } : undefined}
        >
          Powtarzamy
        </Button>

        <Text size="lg" c="dimmed">
          {homeData?.statusText ?? ''}
        </Text>

        {homeData && (
          <Group gap="xs" align="center">
            {homeData.dailyProgress.sessionsToday > 0 ? (
              <>
                <IconCircleCheck size={20} color="#4CAF50" />
                <Text size="sm" c="#4CAF50">
                  {DAILY_PROGRESS.done(homeData.dailyProgress.sessionsToday, homeData.dailyProgress.cardsToday)}
                </Text>
              </>
            ) : (
              <>
                <IconCircle size={20} color="#9E9E9E" />
                <Text size="sm" c="dimmed">
                  {DAILY_PROGRESS.notDone}
                </Text>
              </>
            )}
          </Group>
        )}

        {homeData && homeData.streak > 0 && (
          <Text size="xl" c="#EF5350" fw={700} aria-label={`Seria: ${pluralizeDays(homeData.streak)}`}>
            <span role="img" aria-hidden="true">{'🔥'}</span>{' '}{pluralizeDays(homeData.streak)}
          </Text>
        )}

        {homeData && !homeData.hasNewCards && !homeData.progressionSuggestion && homeData.canStartSession && (
          <Text size="sm" c="dimmed">
            {PROGRESSION.noNewCardsHint}
          </Text>
        )}

        {homeData?.progressionSuggestion && (
          <Paper shadow="xs" p="md" radius="md" withBorder>
            <Stack align="center" gap="sm">
              <Text size="md" ta="center">
                {homeData.progressionSuggestion.message}
              </Text>
              <Button
                color="green"
                onClick={() => void handleUnlockZeszyt(homeData.progressionSuggestion?.nextZeszytNumber ?? 0)}
              >
                {PROGRESSION.unlockButton(homeData.progressionSuggestion.nextZeszytNumber)}
              </Button>
            </Stack>
          </Paper>
        )}

        <NavigationBar onSettingsUnlock={handleSettingsUnlock} />
      </Stack>
    </Center>
  );
}
