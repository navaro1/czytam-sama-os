// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { theme } from '@/theme';
import type { GardenPlot as GardenPlotData, StageMapEntry, GardenTheme } from '@/engine/garden';
import { GardenPlot } from './GardenPlot';
import { StageMap } from './StageMap';

// ---- Helpers ----

function makePlot(overrides?: Partial<GardenPlotData>): GardenPlotData {
  return {
    zeszytNumber: 1,
    plantStage: 'seedling',
    graduatedPercent: 10,
    isUnlocked: true,
    ...overrides,
  };
}

function renderPlot(plot: GardenPlotData, gardenTheme: GardenTheme = 'unicorn') {
  return render(
    <MantineProvider theme={theme}>
      <GardenPlot plot={plot} theme={gardenTheme} delay={0} />
    </MantineProvider>,
  );
}

function makeStageMap(): readonly StageMapEntry[] {
  return [
    { stageNumber: 1, status: 'completed', zeszytRange: [1, 6] },
    { stageNumber: 2, status: 'current', zeszytRange: [7, 9] },
    { stageNumber: 3, status: 'locked', zeszytRange: [0, 0] },
    { stageNumber: 4, status: 'locked', zeszytRange: [10, 13] },
    { stageNumber: 5, status: 'locked', zeszytRange: [14, 18] },
  ];
}

// ---- GardenPlot ----

describe('GardenPlot', () => {
  it('renders zeszyt label', () => {
    renderPlot(makePlot({ zeszytNumber: 5 }));
    expect(screen.getByText('Z.5')).toBeInTheDocument();
  });

  it('renders emoji for seedling', () => {
    renderPlot(makePlot({ plantStage: 'seedling' }));
    expect(screen.getByText('\u{1F331}')).toBeInTheDocument();
  });

  it('applies locked class for locked plot', () => {
    renderPlot(makePlot({ zeszytNumber: 2, isUnlocked: false, plantStage: 'empty' }));
    const plotEl = screen.getByRole('img', { name: /Z\.2/ });
    expect(plotEl.className).toContain('plotLocked');
  });

  it('shows full bloom with unicorn emoji for unicorn theme', () => {
    renderPlot(makePlot({ plantStage: 'full_bloom', graduatedPercent: 100 }), 'unicorn');
    // Should contain both flower and unicorn emoji
    expect(screen.getByText(/\u{1F33A}\u{1F984}/u)).toBeInTheDocument();
  });

  it('shows full bloom with ballerina emoji for ballerina theme', () => {
    renderPlot(makePlot({ plantStage: 'full_bloom', graduatedPercent: 100 }), 'ballerina');
    expect(screen.getByText(/\u{1F33A}\u{1FA70}/u)).toBeInTheDocument();
  });

  it('applies full bloom class', () => {
    renderPlot(makePlot({ zeszytNumber: 1, plantStage: 'full_bloom', graduatedPercent: 100 }));
    const plotEl = screen.getByRole('img', { name: /Z\.1/ });
    expect(plotEl.className).toContain('plotFullBloom');
  });

  it('has accessible label', () => {
    renderPlot(makePlot({ zeszytNumber: 3, plantStage: 'budding' }));
    expect(screen.getByLabelText(/Z\.3/)).toBeInTheDocument();
  });
});

// ---- StageMap ----

describe('StageMap', () => {
  it('renders 5 stage markers', () => {
    render(
      <MantineProvider theme={theme}>
        <StageMap stageMap={makeStageMap()} />
      </MantineProvider>,
    );
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(5);
  });

  it('shows checkmark for completed stage', () => {
    render(
      <MantineProvider theme={theme}>
        <StageMap stageMap={makeStageMap()} />
      </MantineProvider>,
    );
    const completed = screen.getByLabelText(/Etap I.*Ukończony/);
    expect(completed).toBeInTheDocument();
    expect(completed.textContent).toBe('\u2713');
  });

  it('shows current stage label', () => {
    render(
      <MantineProvider theme={theme}>
        <StageMap stageMap={makeStageMap()} />
      </MantineProvider>,
    );
    const current = screen.getByLabelText(/Etap II.*Teraz/);
    expect(current).toBeInTheDocument();
    expect(current.textContent).toContain('Etap II');
  });

  it('applies correct CSS class for current stage marker', () => {
    render(
      <MantineProvider theme={theme}>
        <StageMap stageMap={makeStageMap()} />
      </MantineProvider>,
    );
    const current = screen.getByLabelText(/Etap II.*Teraz/);
    expect(current.className).toContain('stageMarkerCurrent');
  });

  it('applies locked CSS class for locked stage marker', () => {
    render(
      <MantineProvider theme={theme}>
        <StageMap stageMap={makeStageMap()} />
      </MantineProvider>,
    );
    const locked = screen.getByLabelText(/Etap IV.*Zablokowany/);
    expect(locked.className).toContain('stageMarkerLocked');
  });
});
