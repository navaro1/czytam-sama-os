import { GARDEN } from '@/data/messages';
import type { StageMapEntry } from '@/engine/garden';
import styles from './Garden.module.css';

interface StageMapProps {
  readonly stageMap: readonly StageMapEntry[];
}

const STATUS_CLASS: Record<string, string | undefined> = {
  completed: styles.stageMarkerCompleted,
  current: styles.stageMarkerCurrent,
  locked: styles.stageMarkerLocked,
};

export function StageMap({ stageMap }: StageMapProps): React.JSX.Element {
  return (
    <div className={styles.stageRow} role="list" aria-label="Etapy">
      {stageMap.map((entry, i) => {
        const markerClass = `${styles.stageMarker} ${STATUS_CLASS[entry.status] ?? ''}`;
        const statusLabel = entry.status === 'completed'
          ? GARDEN.stageCompleted
          : entry.status === 'current'
            ? GARDEN.stageCurrent
            : GARDEN.stageLocked;

        return (
          <div key={entry.stageNumber} style={{ display: 'contents' }}>
            {i > 0 && (
              <div
                className={`${styles.connector} ${entry.status === 'completed' || stageMap[i - 1]?.status === 'completed' ? styles.connectorCompleted : ''}`}
              />
            )}
            <div
              className={markerClass}
              role="listitem"
              aria-label={`${GARDEN.stageLabel(entry.stageNumber)} — ${statusLabel}`}
            >
              {entry.status === 'completed' ? '\u2713' : GARDEN.stageLabel(entry.stageNumber)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
