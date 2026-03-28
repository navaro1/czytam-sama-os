import { useState, useEffect, useCallback } from 'react';
import {
  Badge,
  Button,
  Center,
  Group,
  Loader,
  Paper,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { IconArrowLeft } from '@tabler/icons-react';
import { createEmptyCard } from 'ts-fsrs';
import {
  getCompletedSessions,
  getAllReviewLogs,
  getDifficultCardStates,
  getUnlockedZeszyty,
  getStuckCardStates,
  suspendCard,
  upsertCardState,
} from '@/db';
import { DASHBOARD, STUCK_CARDS } from '@/data/messages';
import { getCardById } from '@/data/curriculum';
import { checkZeszytReadiness } from '@/engine/progression';
import type { ZeszytReadiness } from '@/engine/progression';
import {
  computeSessionStats,
  computeProgressTrend,
  findDifficultCards,
  findStuckCards,
  computeStreakForDashboard,
} from '@/engine/dashboard';
import type { SessionStat, ProgressPoint, DifficultCard, StuckCard } from '@/engine/dashboard';
import { ProgressChart } from '@/components/Dashboard';
import type { CurriculumCard } from '@/types';

export { Page };

const DIFFICULT_STABILITY_THRESHOLD = 2.0;

function Page(): React.JSX.Element {
  const [loading, setLoading] = useState(true);
  const [sessionStats, setSessionStats] = useState<SessionStat[]>([]);
  const [progressPoints, setProgressPoints] = useState<ProgressPoint[]>([]);
  const [zeszytReadiness, setZeszytReadiness] = useState<ZeszytReadiness[]>([]);
  const [difficultCards, setDifficultCards] = useState<DifficultCard[]>([]);
  const [stuckCards, setStuckCards] = useState<StuckCard[]>([]);
  const [streakCurrent, setStreakCurrent] = useState(0);
  const [streakLongest, setStreakLongest] = useState(0);

  const loadData = useCallback(async (): Promise<void> => {
    const [sessions, reviewLogs, cardStates, unlocked, stuckCardStates] = await Promise.all([
      getCompletedSessions(),
      getAllReviewLogs(),
      getDifficultCardStates(DIFFICULT_STABILITY_THRESHOLD),
      getUnlockedZeszyty(),
      getStuckCardStates(),
    ]);

    setSessionStats(computeSessionStats(sessions));
    setProgressPoints(computeProgressTrend(reviewLogs));

    // Streak
    const streak = computeStreakForDashboard(sessions, new Date());
    setStreakCurrent(streak.current);
    setStreakLongest(streak.longest);

    // Build curriculum map for difficult cards
    const currMap = new Map<string, CurriculumCard>();
    for (const cs of cardStates) {
      const card = getCardById(cs.card_id);
      if (card) currMap.set(cs.card_id, card);
    }
    setDifficultCards(findDifficultCards(cardStates, currMap));

    // Build curriculum map for stuck cards
    const stuckCurrMap = new Map<string, CurriculumCard>();
    for (const cs of stuckCardStates) {
      const card = getCardById(cs.card_id);
      if (card) stuckCurrMap.set(cs.card_id, card);
    }
    setStuckCards(findStuckCards(stuckCardStates, stuckCurrMap));

    // Refresh and collect zeszyt readiness
    const readinessList: ZeszytReadiness[] = [];
    for (const row of unlocked) {
      const r = await checkZeszytReadiness(row.zeszyt_number);
      readinessList.push(r);
    }
    setZeszytReadiness(readinessList);

    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSuspend = useCallback(async (cardId: string): Promise<void> => {
    await suspendCard(cardId);
    await loadData();
  }, [loadData]);

  const handleReset = useCallback(async (cardId: string): Promise<void> => {
    const freshCard = createEmptyCard(new Date());
    await upsertCardState(cardId, freshCard);
    await loadData();
  }, [loadData]);

  if (loading) {
    return (
      <Center h="100vh">
        <Loader size="lg" />
      </Center>
    );
  }

  return (
    <Center mih="100vh" p="md" style={{ alignItems: 'flex-start' }}>
      <Paper shadow="sm" p="xl" radius="md" maw={700} w="100%">
        <Stack gap="lg">
          <Group justify="space-between" align="center">
            <Button
              variant="subtle"
              leftSection={<IconArrowLeft size={18} />}
              onClick={() => { window.location.href = '/settings'; }}
              aria-label={DASHBOARD.backButton}
            >
              {DASHBOARD.backButton}
            </Button>
            <Title order={2} c="#1A1A2E">
              {DASHBOARD.title}
            </Title>
            <div style={{ width: 80 }} />
          </Group>

          <SessionHistorySection
            stats={sessionStats}
            streakCurrent={streakCurrent}
            streakLongest={streakLongest}
          />
          <ProgressChartSection points={progressPoints} />
          <ZeszytStatsSection readiness={zeszytReadiness} />
          <StuckCardsSection
            cards={stuckCards}
            onSuspend={(id) => void handleSuspend(id)}
            onReset={(id) => void handleReset(id)}
          />
          <DifficultCardsSection cards={difficultCards} />
        </Stack>
      </Paper>
    </Center>
  );
}

// ---- Sub-components ----

function SessionHistorySection({
  stats,
  streakCurrent,
  streakLongest,
}: {
  readonly stats: readonly SessionStat[];
  readonly streakCurrent: number;
  readonly streakLongest: number;
}): React.JSX.Element {
  return (
    <Paper withBorder p="sm" radius="sm">
      <Stack gap="xs">
        <Group justify="space-between">
          <Text size="sm" fw={600} c="dimmed">
            {DASHBOARD.sessionHistoryTitle}
          </Text>
          {(streakCurrent > 0 || streakLongest > 0) && (
            <Text size="sm" c="dimmed">
              Seria: {streakCurrent} dni (najd.: {streakLongest})
            </Text>
          )}
        </Group>
        {stats.length === 0 ? (
          <Text c="dimmed" size="sm">{DASHBOARD.sessionHistoryEmpty}</Text>
        ) : (
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{DASHBOARD.sessionDate}</Table.Th>
                <Table.Th>{DASHBOARD.sessionDuration}</Table.Th>
                <Table.Th>{DASHBOARD.sessionCards}</Table.Th>
                <Table.Th>{DASHBOARD.sessionCorrect}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {stats.map((s) => (
                <Table.Tr key={s.id}>
                  <Table.Td>{s.date}</Table.Td>
                  <Table.Td>{DASHBOARD.durationMinutes(s.durationMinutes)}</Table.Td>
                  <Table.Td>{s.totalCards}</Table.Td>
                  <Table.Td>{s.correctPercent}%</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Stack>
    </Paper>
  );
}

function ProgressChartSection({ points }: { readonly points: readonly ProgressPoint[] }): React.JSX.Element {
  return (
    <Paper withBorder p="sm" radius="sm">
      <Stack gap="xs">
        <Text size="sm" fw={600} c="dimmed">
          {DASHBOARD.progressChartTitle}
        </Text>
        <ProgressChart points={points} />
      </Stack>
    </Paper>
  );
}

function ZeszytStatsSection({ readiness }: { readonly readiness: readonly ZeszytReadiness[] }): React.JSX.Element {
  return (
    <Paper withBorder p="sm" radius="sm">
      <Stack gap="xs">
        <Text size="sm" fw={600} c="dimmed">
          {DASHBOARD.zeszytStatsTitle}
        </Text>
        {readiness.length === 0 ? (
          <Text c="dimmed" size="sm">{DASHBOARD.zeszytStatsEmpty}</Text>
        ) : (
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{DASHBOARD.zeszytHeader}</Table.Th>
                <Table.Th>{DASHBOARD.zeszytCompletion}</Table.Th>
                <Table.Th>{DASHBOARD.zeszytStability}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {readiness.map((r) => (
                <Table.Tr key={r.zeszytNumber}>
                  <Table.Td>Zeszyt {r.zeszytNumber}</Table.Td>
                  <Table.Td>
                    <Badge
                      color={r.graduatedPercent >= 80 ? 'green' : r.graduatedPercent >= 40 ? 'yellow' : 'gray'}
                      variant="light"
                      size="sm"
                    >
                      {Math.round(r.graduatedPercent)}%
                    </Badge>
                  </Table.Td>
                  <Table.Td>{r.avgStability.toFixed(1)}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Stack>
    </Paper>
  );
}

function StuckCardsSection({
  cards,
  onSuspend,
  onReset,
}: {
  readonly cards: readonly StuckCard[];
  readonly onSuspend: (cardId: string) => void;
  readonly onReset: (cardId: string) => void;
}): React.JSX.Element {
  return (
    <Paper withBorder p="sm" radius="sm">
      <Stack gap="xs">
        <Text size="sm" fw={600} c="dimmed">
          {STUCK_CARDS.title}
        </Text>
        {cards.length === 0 ? (
          <Text c="dimmed" size="sm">{STUCK_CARDS.empty}</Text>
        ) : (
          <>
            <Text size="xs" c="dimmed">
              {STUCK_CARDS.helpText}
            </Text>
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{STUCK_CARDS.cardHeader}</Table.Th>
                  <Table.Th>{STUCK_CARDS.stabilityHeader}</Table.Th>
                  <Table.Th>{STUCK_CARDS.lapsesHeader}</Table.Th>
                  <Table.Th>{STUCK_CARDS.actionsHeader}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {cards.map((c) => (
                  <Table.Tr key={c.cardId}>
                    <Table.Td fw={700}>{c.frontText}</Table.Td>
                    <Table.Td>{c.stability}</Table.Td>
                    <Table.Td>{c.lapses}</Table.Td>
                    <Table.Td>
                      <Group gap="xs">
                        <Button
                          size="xs"
                          variant="light"
                          color="yellow"
                          onClick={() => onSuspend(c.cardId)}
                        >
                          {STUCK_CARDS.suspendButton}
                        </Button>
                        <Button
                          size="xs"
                          variant="light"
                          color="blue"
                          onClick={() => onReset(c.cardId)}
                        >
                          {STUCK_CARDS.resetButton}
                        </Button>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </>
        )}
      </Stack>
    </Paper>
  );
}

function DifficultCardsSection({ cards }: { readonly cards: readonly DifficultCard[] }): React.JSX.Element {
  return (
    <Paper withBorder p="sm" radius="sm">
      <Stack gap="xs">
        <Text size="sm" fw={600} c="dimmed">
          {DASHBOARD.difficultCardsTitle}
        </Text>
        {cards.length === 0 ? (
          <Text c="dimmed" size="sm">{DASHBOARD.difficultCardsEmpty}</Text>
        ) : (
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{DASHBOARD.difficultCardText}</Table.Th>
                <Table.Th>{DASHBOARD.difficultCardStability}</Table.Th>
                <Table.Th>{DASHBOARD.difficultCardLapses}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {cards.map((c) => (
                <Table.Tr key={c.cardId}>
                  <Table.Td fw={700}>{c.frontText}</Table.Td>
                  <Table.Td>{c.stability}</Table.Td>
                  <Table.Td>{c.lapses}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Stack>
    </Paper>
  );
}
