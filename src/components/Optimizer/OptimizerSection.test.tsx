// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { theme } from '@/theme';
import { OptimizerSection } from './OptimizerSection';

// Mock DB queries
const mockGetReviewLogCount = vi.fn().mockResolvedValue(0);
const mockGetAllReviewLogs = vi.fn().mockResolvedValue([]);
const mockSetSetting = vi.fn().mockResolvedValue(undefined);

vi.mock('@/db', () => ({
  getReviewLogCount: (...args: unknown[]) => mockGetReviewLogCount(...args),
  getAllReviewLogs: (...args: unknown[]) => mockGetAllReviewLogs(...args),
  setSetting: (...args: unknown[]) => mockSetSetting(...args),
}));

// Mock fsrs engine
vi.mock('@/engine/fsrs', () => ({
  CHILD_FSRS_PARAMS: {
    w: [0.212, 0.65, 1.2, 4.0, 6.4133, 0.8334, 3.0194, 0.001,
      1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014,
      1.8729, 0.5425, 0.0912, 0.0658, 0.1542],
  },
  loadActiveParams: vi.fn().mockResolvedValue({
    w: [0.212, 0.65, 1.2, 4.0, 6.4133, 0.8334, 3.0194, 0.001,
      1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014,
      1.8729, 0.5425, 0.0912, 0.0658, 0.1542],
  }),
  initializeActiveScheduler: vi.fn().mockResolvedValue(undefined),
}));

function renderSection(): ReturnType<typeof render> {
  return render(
    <MantineProvider theme={theme}>
      <OptimizerSection />
    </MantineProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('OptimizerSection', () => {
  it('shows not-enough-data message when count < 500', async () => {
    mockGetReviewLogCount.mockResolvedValue(123);
    renderSection();

    await waitFor(() => {
      expect(screen.getByText(/123/)).toBeDefined();
    });
  });

  it('shows optimize button when count >= 500 and SharedArrayBuffer available', async () => {
    mockGetReviewLogCount.mockResolvedValue(600);
    // SharedArrayBuffer is available in the test env by default
    vi.stubGlobal('SharedArrayBuffer', ArrayBuffer);

    renderSection();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /optymalizuj/i })).toBeDefined();
    });

    vi.unstubAllGlobals();
  });

  it('shows not-supported message when SharedArrayBuffer is unavailable', async () => {
    // We need to test what happens when SharedArrayBuffer is not defined.
    // Since the component checks typeof SharedArrayBuffer at construction time,
    // we need to unmock it before rendering.
    const original = globalThis.SharedArrayBuffer;
    // @ts-expect-error -- intentionally removing for test
    delete globalThis.SharedArrayBuffer;

    mockGetReviewLogCount.mockResolvedValue(600);

    // Need to re-import to get fresh state with SharedArrayBuffer check
    const { OptimizerSection: FreshSection } = await import('./OptimizerSection');
    render(
      <MantineProvider theme={theme}>
        <FreshSection />
      </MantineProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/nie jest dostępna/i)).toBeDefined();
    });

    globalThis.SharedArrayBuffer = original;
  });
});
