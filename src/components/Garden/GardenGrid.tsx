import { SimpleGrid, Text } from '@mantine/core';
import { getAllZeszyty } from '@/data/curriculum';
import { GARDEN } from '@/data/messages';
import type { GardenPlot as GardenPlotData, GardenTheme } from '@/engine/garden';
import { GardenPlot } from './GardenPlot';
import styles from './Garden.module.css';

interface GardenGridProps {
  readonly plots: readonly GardenPlotData[];
  readonly theme: GardenTheme;
}

interface StageGroup {
  readonly stage: number;
  readonly plots: readonly GardenPlotData[];
}

function groupPlotsByStage(plots: readonly GardenPlotData[]): readonly StageGroup[] {
  const zeszyty = getAllZeszyty();
  const stageMap = new Map<number, GardenPlotData[]>();
  const stageOrder: number[] = [];

  for (const plot of plots) {
    const zeszyt = zeszyty.find((z) => z.number === plot.zeszytNumber);
    const stage = zeszyt?.stage ?? 1;
    const existing = stageMap.get(stage);
    if (existing) {
      existing.push(plot);
    } else {
      stageMap.set(stage, [plot]);
      stageOrder.push(stage);
    }
  }

  return stageOrder.map((stage) => ({
    stage,
    plots: stageMap.get(stage) ?? [],
  }));
}

export function GardenGrid({ plots, theme }: GardenGridProps): React.JSX.Element {
  const groups = groupPlotsByStage(plots);
  let plotIndex = 0;

  return (
    <div>
      {groups.map((group) => (
        <div key={group.stage} style={{ marginBottom: 16 }}>
          <Text className={styles.stageGroupLabel}>
            {GARDEN.stageLabel(group.stage)}
          </Text>
          <SimpleGrid cols={{ base: 3, xs: 4, sm: 6 }} spacing="sm">
            {group.plots.map((plot) => {
              const delay = plotIndex * 50;
              plotIndex++;
              return (
                <GardenPlot
                  key={plot.zeszytNumber}
                  plot={plot}
                  theme={theme}
                  delay={delay}
                />
              );
            })}
          </SimpleGrid>
        </div>
      ))}
    </div>
  );
}
