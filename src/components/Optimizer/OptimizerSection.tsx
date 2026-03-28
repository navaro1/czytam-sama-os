import { useState, useEffect, useCallback, useRef } from 'react';
import { Button, Group, Paper, Progress, Stack, Text } from '@mantine/core';
import { getReviewLogCount, getAllReviewLogs, setSetting } from '@/db';
import { OPTIMIZATION } from '@/data/messages';
import { prepareTrainingData, hasSignificantChange } from '@/engine/optimizer';
import { CHILD_FSRS_PARAMS, initializeActiveScheduler, loadActiveParams } from '@/engine/fsrs';
import type { WorkerOutMessage, ProgressMessage } from '@/workers/optimizer';

export { OptimizerSection };

type OptimizerState = 'idle' | 'running' | 'complete' | 'accepted' | 'rejected';

function OptimizerSection(): React.JSX.Element | null {
  const [state, setState] = useState<OptimizerState>('idle');
  const [reviewCount, setReviewCount] = useState(0);
  const [progressValue, setProgressValue] = useState(0);
  const [newParams, setNewParams] = useState<number[] | null>(null);
  const [currentParams, setCurrentParams] = useState<readonly number[]>(CHILD_FSRS_PARAMS.w);
  const [isSignificant, setIsSignificant] = useState(false);
  const [sharedArrayBufferAvailable] = useState(() => typeof SharedArrayBuffer !== 'undefined');
  const workerRef = useRef<Worker | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressDataRef = useRef<{ buffer: ArrayBuffer; pointer: number } | null>(null);

  useEffect(() => {
    async function loadCount(): Promise<void> {
      const count = await getReviewLogCount();
      setReviewCount(count);
      const params = await loadActiveParams();
      setCurrentParams(params.w);
    }
    void loadCount();

    return () => {
      if (pollRef.current !== null) clearInterval(pollRef.current);
      workerRef.current?.terminate();
    };
  }, []);

  const handleOptimize = useCallback(async () => {
    setState('running');
    setProgressValue(0);

    const logs = await getAllReviewLogs();
    const training = prepareTrainingData(logs);
    if (!training) {
      setState('idle');
      return;
    }

    const worker = new Worker(
      new URL('@/workers/optimizer.ts', import.meta.url),
      { type: 'module' },
    );
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<WorkerOutMessage>) => {
      const msg = event.data;
      if (msg.type === 'progress') {
        const progressMsg = msg as ProgressMessage;
        progressDataRef.current = { buffer: progressMsg.buffer, pointer: progressMsg.pointer };

        // Start polling progress
        if (pollRef.current !== null) clearInterval(pollRef.current);
        pollRef.current = setInterval(async () => {
          const data = progressDataRef.current;
          if (!data) return;
          try {
            const { getProgress } = await import('fsrs-browser');
            const p = getProgress(data.buffer, data.pointer);
            if (p.itemsTotal > 0) {
              setProgressValue(Math.round((p.itemsProcessed / p.itemsTotal) * 100));
            }
          } catch {
            // Progress polling may fail after completion
          }
        }, 200);
      } else if (msg.type === 'result') {
        if (pollRef.current !== null) clearInterval(pollRef.current);
        setProgressValue(100);
        const result = msg.parameters;
        setNewParams(result);
        setIsSignificant(hasSignificantChange(currentParams, result));
        setState('complete');
        worker.terminate();
      } else if (msg.type === 'error') {
        if (pollRef.current !== null) clearInterval(pollRef.current);
        setState('idle');
        worker.terminate();
      }
    };

    worker.postMessage({
      type: 'optimize',
      ratings: training.ratings,
      deltaDays: training.deltaDays,
      lengths: training.lengths,
    });
  }, [currentParams]);

  const handleAccept = useCallback(async () => {
    if (!newParams) return;
    await setSetting('fsrs_custom_w', JSON.stringify(newParams));
    await initializeActiveScheduler();
    setCurrentParams(newParams);
    setState('accepted');
  }, [newParams]);

  const handleReject = useCallback(() => {
    setState('rejected');
  }, []);

  const handleCancel = useCallback(() => {
    if (pollRef.current !== null) clearInterval(pollRef.current);
    workerRef.current?.terminate();
    setState('idle');
  }, []);

  if (reviewCount < 500 && state === 'idle') {
    return (
      <Paper withBorder p="sm" radius="sm">
        <Stack gap="xs">
          <Text size="sm" fw={600} c="dimmed">
            {OPTIMIZATION.title}
          </Text>
          <Text size="sm">
            {OPTIMIZATION.notEnoughData(reviewCount)}
          </Text>
        </Stack>
      </Paper>
    );
  }

  if (!sharedArrayBufferAvailable && state === 'idle') {
    return (
      <Paper withBorder p="sm" radius="sm">
        <Stack gap="xs">
          <Text size="sm" fw={600} c="dimmed">
            {OPTIMIZATION.title}
          </Text>
          <Text size="sm">
            {OPTIMIZATION.notSupported}
          </Text>
        </Stack>
      </Paper>
    );
  }

  return (
    <Paper withBorder p="sm" radius="sm">
      <Stack gap="xs">
        <Text size="sm" fw={600} c="dimmed">
          {OPTIMIZATION.title}
        </Text>

        {state === 'idle' && (
          <Button
            variant="light"
            size="sm"
            onClick={() => void handleOptimize()}
          >
            {OPTIMIZATION.button}
          </Button>
        )}

        {state === 'running' && (
          <>
            <Text size="sm">{OPTIMIZATION.inProgress}</Text>
            <Progress value={progressValue} size="md" aria-label={OPTIMIZATION.progressLabel} />
            <Button variant="subtle" size="xs" onClick={handleCancel}>
              {OPTIMIZATION.cancelButton}
            </Button>
          </>
        )}

        {state === 'complete' && newParams && (
          <>
            <Text size="sm">{OPTIMIZATION.completed}</Text>
            {isSignificant ? (
              <Text size="xs" c="dimmed">{OPTIMIZATION.significantChange}</Text>
            ) : (
              <Text size="xs" c="dimmed">{OPTIMIZATION.noSignificantChange}</Text>
            )}
            <Group gap="sm">
              <Button size="sm" onClick={() => void handleAccept()}>
                {OPTIMIZATION.accept}
              </Button>
              <Button size="sm" variant="subtle" onClick={handleReject}>
                {OPTIMIZATION.reject}
              </Button>
            </Group>
          </>
        )}

        {state === 'accepted' && (
          <Text size="sm" c="green">{OPTIMIZATION.accepted}</Text>
        )}

        {state === 'rejected' && (
          <Text size="sm" c="dimmed">{OPTIMIZATION.rejected}</Text>
        )}
      </Stack>
    </Paper>
  );
}
