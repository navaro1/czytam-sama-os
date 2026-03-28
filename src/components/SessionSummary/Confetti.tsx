import { useMemo } from 'react';
import styles from './SessionSummary.module.css';

const COLORS = ['#4CAF50', '#5C6BC0', '#EF5350', '#FFD54F', '#FF9800', '#E91E63', '#00BCD4', '#9C27B0', '#8BC34A'];
const PARTICLE_COUNT = 80;

interface Particle {
  readonly id: number;
  readonly left: string;
  readonly color: string;
  readonly delay: string;
  readonly duration: string;
  readonly size: number;
  readonly shape: 'square' | 'circle' | 'rect';
  readonly sway: number;
}

function generateParticles(): readonly Particle[] {
  const particles: Particle[] = [];
  const shapes = ['square', 'circle', 'rect'] as const;
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push({
      id: i,
      left: `${Math.random() * 100}%`,
      color: COLORS[i % COLORS.length] ?? COLORS[0] ?? '#FFD54F',
      delay: `${Math.random() * 2}s`,
      duration: `${2 + Math.random() * 2.5}s`,
      size: 6 + Math.random() * 10,
      shape: shapes[i % 3] ?? 'square',
      sway: -40 + Math.random() * 80,
    });
  }
  return particles;
}

function shapeStyle(p: Particle): React.CSSProperties {
  if (p.shape === 'circle') {
    return { width: p.size, height: p.size, borderRadius: '50%' };
  }
  if (p.shape === 'rect') {
    return { width: p.size * 0.5, height: p.size * 1.4, borderRadius: 1 };
  }
  return { width: p.size, height: p.size, borderRadius: 2 };
}

export function Confetti(): React.JSX.Element {
  const particles = useMemo(generateParticles, []);

  return (
    <div className={styles['confettiContainer']} aria-hidden="true">
      {particles.map((p) => (
        <span
          key={p.id}
          className={styles['particle']}
          style={{
            left: p.left,
            backgroundColor: p.color,
            '--delay': p.delay,
            '--duration': p.duration,
            '--sway': `${p.sway}px`,
            ...shapeStyle(p),
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
