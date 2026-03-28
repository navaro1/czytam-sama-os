import { describe, it, expect } from 'vitest';
import { SessionCardSource } from '@/types';
import type { SessionCard } from '@/types';
import { buildSessionQueue } from './spacing';

// ---- Helpers ----

function reviewIds(n: number): string[] {
  return Array.from({ length: n }, (_, i) => `r${i + 1}`);
}

function newIds(n: number): string[] {
  return Array.from({ length: n }, (_, i) => `n${i + 1}`);
}

function hasAdjacentNew(queue: SessionCard[]): boolean {
  for (let i = 0; i < queue.length - 1; i++) {
    const curr = queue[i];
    const next = queue[i + 1];
    if (curr && next && curr.source === SessionCardSource.New && next.source === SessionCardSource.New) {
      return true;
    }
  }
  return false;
}

// ---- Tests ----

describe('buildSessionQueue', () => {
  // ---- R5: no two new cards adjacent ----

  it('R5: no adjacent new cards with ample reviews', () => {
    const queue = buildSessionQueue(reviewIds(6), newIds(2));
    expect(hasAdjacentNew(queue)).toBe(false);
  });

  it('R5: no adjacent new cards with scarce reviews', () => {
    const queue = buildSessionQueue(reviewIds(2), newIds(2));
    expect(hasAdjacentNew(queue)).toBe(false);
  });

  it('R5: no adjacent new cards with zero reviews', () => {
    const queue = buildSessionQueue([], newIds(3));
    expect(hasAdjacentNew(queue)).toBe(false);
  });

  // ---- R2: echo distance ----

  it('R2: echo is 2-3 positions after its new card (ample reviews)', () => {
    const queue = buildSessionQueue(reviewIds(6), newIds(2));

    for (const newId of newIds(2)) {
      const newIdx = queue.findIndex(c => c.curriculumCardId === newId && c.source === SessionCardSource.New);
      const echoIdx = queue.findIndex(c => c.curriculumCardId === newId && c.source === SessionCardSource.Echo);
      expect(newIdx, `new card ${newId} not found`).toBeGreaterThanOrEqual(0);
      expect(echoIdx, `echo for ${newId} not found`).toBeGreaterThanOrEqual(0);
      const distance = echoIdx - newIdx;
      expect(distance, `echo distance for ${newId}: ${distance}`).toBeGreaterThanOrEqual(2);
      expect(distance, `echo distance for ${newId}: ${distance}`).toBeLessThanOrEqual(3);
    }
  });

  it('R2: echo always comes after its new card (scarce reviews)', () => {
    const queue = buildSessionQueue(reviewIds(1), newIds(3));

    for (const id of newIds(3)) {
      const newIdx = queue.findIndex(c => c.curriculumCardId === id && c.source === SessionCardSource.New);
      const echoIdx = queue.findIndex(c => c.curriculumCardId === id && c.source === SessionCardSource.Echo);
      expect(echoIdx).toBeGreaterThan(newIdx);
    }
  });

  // ---- R1: min 2 cards between consecutive new cards (ample reviews) ----

  it('R1: min 2 cards between consecutive new cards (ample reviews)', () => {
    const queue = buildSessionQueue(reviewIds(8), newIds(3));
    const newPositions = queue
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => c.source === SessionCardSource.New)
      .map(({ i }) => i);

    for (let j = 0; j < newPositions.length - 1; j++) {
      const pos = newPositions[j];
      const nextPos = newPositions[j + 1];
      if (pos !== undefined && nextPos !== undefined) {
        const gap = nextPos - pos - 1;
        expect(gap, `gap between new cards at ${pos} and ${nextPos}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  // ---- R3: min 1 card between new cards (scarce reviews) ----

  it('R3: min 1 card between new cards (scarce reviews)', () => {
    const queue = buildSessionQueue(reviewIds(2), newIds(3));
    const newPositions = queue
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => c.source === SessionCardSource.New)
      .map(({ i }) => i);

    for (let j = 0; j < newPositions.length - 1; j++) {
      const pos = newPositions[j];
      const nextPos = newPositions[j + 1];
      if (pos !== undefined && nextPos !== undefined) {
        const gap = nextPos - pos - 1;
        expect(gap, `gap between new cards at ${pos} and ${nextPos}`).toBeGreaterThanOrEqual(1);
      }
    }
  });

  // ---- R7: last card is review or echo ----

  it('R7: last card is review or echo (ample reviews)', () => {
    const queue = buildSessionQueue(reviewIds(6), newIds(2));
    const last = queue[queue.length - 1];
    expect(last).toBeDefined();
    if (last) {
      expect([SessionCardSource.Review, SessionCardSource.Echo]).toContain(last.source);
    }
  });

  it('R7: last card is review or echo (zero reviews)', () => {
    const queue = buildSessionQueue([], newIds(2));
    const last = queue[queue.length - 1];
    expect(last).toBeDefined();
    if (last) {
      expect([SessionCardSource.Review, SessionCardSource.Echo]).toContain(last.source);
    }
  });

  // ---- Card count invariant ----

  it('card count: exactly N new + N echo + M review', () => {
    const N = 3;
    const M = 5;
    const queue = buildSessionQueue(reviewIds(M), newIds(N));

    const newCards = queue.filter(c => c.source === SessionCardSource.New);
    const echoCards = queue.filter(c => c.source === SessionCardSource.Echo);
    const reviewCards = queue.filter(c => c.source === SessionCardSource.Review);

    expect(newCards).toHaveLength(N);
    expect(echoCards).toHaveLength(N);
    expect(reviewCards).toHaveLength(M);
    expect(queue).toHaveLength(N + N + M);
  });

  // ---- Acceptance criteria from spec ----

  it('AC1: 2 new + 6 review → correct queue structure', () => {
    const queue = buildSessionQueue(reviewIds(6), ['A', 'U']);

    // A appears at position 1 or 2 (0-indexed: after warmup review)
    const aNewIdx = queue.findIndex(c => c.curriculumCardId === 'A' && c.source === SessionCardSource.New);
    expect(aNewIdx).toBeLessThanOrEqual(2);

    // Min 2 review cards between A and U
    const uNewIdx = queue.findIndex(c => c.curriculumCardId === 'U' && c.source === SessionCardSource.New);
    const gap = uNewIdx - aNewIdx - 1;
    expect(gap).toBeGreaterThanOrEqual(2);

    // Echo of A at 2-3 positions from A
    const aEchoIdx = queue.findIndex(c => c.curriculumCardId === 'A' && c.source === SessionCardSource.Echo);
    const echoDistance = aEchoIdx - aNewIdx;
    expect(echoDistance).toBeGreaterThanOrEqual(2);
    expect(echoDistance).toBeLessThanOrEqual(3);
  });

  it('AC2: 2 new + 2 review → min 1 card between new, no adjacent new', () => {
    const queue = buildSessionQueue(reviewIds(2), ['A', 'U']);

    // No adjacent new
    expect(hasAdjacentNew(queue)).toBe(false);

    // Min 1 card between new cards
    const aIdx = queue.findIndex(c => c.curriculumCardId === 'A' && c.source === SessionCardSource.New);
    const uIdx = queue.findIndex(c => c.curriculumCardId === 'U' && c.source === SessionCardSource.New);
    expect(uIdx - aIdx - 1).toBeGreaterThanOrEqual(1);
  });

  // ---- Warmup behavior ----

  it('first card is review when reviews are ample', () => {
    const queue = buildSessionQueue(reviewIds(6), newIds(2));
    const first = queue[0];
    expect(first).toBeDefined();
    if (first) {
      expect(first.source).toBe(SessionCardSource.Review);
    }
  });

  it('first card is new when reviews are scarce', () => {
    const queue = buildSessionQueue(reviewIds(2), newIds(2));
    const first = queue[0];
    expect(first).toBeDefined();
    if (first) {
      expect(first.source).toBe(SessionCardSource.New);
    }
  });

  // ---- Edge cases ----

  it('0 new + N review → all review cards', () => {
    const queue = buildSessionQueue(reviewIds(5), []);
    expect(queue).toHaveLength(5);
    for (const card of queue) {
      expect(card.source).toBe(SessionCardSource.Review);
    }
  });
});
