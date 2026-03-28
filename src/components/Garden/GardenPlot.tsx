import { GARDEN } from '@/data/messages';
import { getPlotEmoji } from '@/engine/garden';
import type { GardenPlot as GardenPlotData, GardenTheme } from '@/engine/garden';
import styles from './Garden.module.css';

interface GardenPlotProps {
  readonly plot: GardenPlotData;
  readonly theme: GardenTheme;
  readonly delay: number;
}

export function GardenPlot({ plot, theme, delay }: GardenPlotProps): React.JSX.Element {
  const emoji = getPlotEmoji(plot.plantStage, theme);
  const label = GARDEN.plantLabels[plot.plantStage];

  const className = [
    styles.plot,
    !plot.isUnlocked && styles.plotLocked,
    plot.plantStage === 'full_bloom' && styles.plotFullBloom,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={className}
      style={{ '--delay': `${delay}ms` } as React.CSSProperties}
      aria-label={`Z.${plot.zeszytNumber} — ${label}`}
      role="img"
    >
      {emoji && <span className={styles.plotEmoji}>{emoji}</span>}
      <span className={styles.plotLabel}>Z.{plot.zeszytNumber}</span>
    </div>
  );
}
