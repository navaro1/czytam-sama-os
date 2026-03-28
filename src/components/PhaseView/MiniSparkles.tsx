import { useMemo } from 'react';
import styles from './PhaseView.module.css';

const SPARKLE_COLORS = ['#FFD54F', '#4CAF50', '#FF9800', '#E91E63', '#5C6BC0', '#00BCD4'];
const SPARKLE_COUNT = 12;

interface Sparkle {
  readonly id: number;
  readonly angle: number;
  readonly distance: number;
  readonly size: number;
  readonly color: string;
  readonly delay: number;
}

function generateSparkles(): readonly Sparkle[] {
  const sparkles: Sparkle[] = [];
  for (let i = 0; i < SPARKLE_COUNT; i++) {
    sparkles.push({
      id: i,
      angle: (360 / SPARKLE_COUNT) * i + (Math.random() * 20 - 10),
      distance: 30 + Math.random() * 40,
      size: 4 + Math.random() * 6,
      color: SPARKLE_COLORS[i % SPARKLE_COLORS.length] ?? '#FFD54F',
      delay: Math.random() * 0.15,
    });
  }
  return sparkles;
}

export function MiniSparkles(): React.JSX.Element {
  const sparkles = useMemo(generateSparkles, []);

  return (
    <span className={styles.sparkleContainer} aria-hidden="true">
      {sparkles.map((s) => {
        const rad = (s.angle * Math.PI) / 180;
        const x = Math.cos(rad) * s.distance;
        const y = Math.sin(rad) * s.distance;
        return (
          <span
            key={s.id}
            className={styles.sparkle}
            style={{
              '--sparkle-x': `${x}px`,
              '--sparkle-y': `${y}px`,
              '--sparkle-delay': `${s.delay}s`,
              width: s.size,
              height: s.size,
              backgroundColor: s.color,
            } as React.CSSProperties}
          />
        );
      })}
    </span>
  );
}
