import { describe, it, expect } from 'vitest';
import type { Zeszyt } from '@/types';
import type { CurriculumProgressRow } from '@/db/schema';
import {
  getPlantStage,
  getPlotEmoji,
  buildGardenPlots,
  buildStageMap,
} from './garden';

// ---- Helpers ----

function makeZeszyt(number: number, stage: number): Zeszyt {
  return { number, stage, title: `Z${number}`, cards: [] };
}

function makeProgressRow(
  zeszytNumber: number,
  graduatedPercent: number,
  unlocked = 1,
): CurriculumProgressRow {
  return {
    id: zeszytNumber,
    zeszyt_number: zeszytNumber,
    unlocked,
    unlocked_at: unlocked ? '2024-01-01 00:00:00' : null,
    graduated_percent: graduatedPercent,
    avg_stability: 5.0,
  };
}

// ---- getPlantStage ----

describe('getPlantStage', () => {
  it('returns empty for 0%', () => {
    expect(getPlantStage(0)).toBe('empty');
  });

  it('returns seedling for 1%', () => {
    expect(getPlantStage(1)).toBe('seedling');
  });

  it('returns seedling for 25%', () => {
    expect(getPlantStage(25)).toBe('seedling');
  });

  it('returns small_plant for 26%', () => {
    expect(getPlantStage(26)).toBe('small_plant');
  });

  it('returns small_plant for 50%', () => {
    expect(getPlantStage(50)).toBe('small_plant');
  });

  it('returns budding for 51%', () => {
    expect(getPlantStage(51)).toBe('budding');
  });

  it('returns budding for 57% (AC1: 4/7 Review)', () => {
    expect(getPlantStage(57)).toBe('budding');
  });

  it('returns budding for 75%', () => {
    expect(getPlantStage(75)).toBe('budding');
  });

  it('returns blooming for 76%', () => {
    expect(getPlantStage(76)).toBe('blooming');
  });

  it('returns blooming for 99%', () => {
    expect(getPlantStage(99)).toBe('blooming');
  });

  it('returns full_bloom for 100%', () => {
    expect(getPlantStage(100)).toBe('full_bloom');
  });
});

// ---- getPlotEmoji ----

describe('getPlotEmoji', () => {
  it('returns correct emoji per stage', () => {
    expect(getPlotEmoji('empty', 'unicorn')).toBe('');
    expect(getPlotEmoji('seedling', 'unicorn')).toBe('\u{1F331}');
    expect(getPlotEmoji('small_plant', 'unicorn')).toBe('\u{1F33F}');
    expect(getPlotEmoji('budding', 'unicorn')).toBe('\u{1FAB4}');
    expect(getPlotEmoji('blooming', 'unicorn')).toBe('\u{1F338}');
  });

  it('adds unicorn decoration at full_bloom for unicorn theme', () => {
    expect(getPlotEmoji('full_bloom', 'unicorn')).toBe('\u{1F33A}\u{1F984}');
  });

  it('adds ballerina decoration at full_bloom for ballerina theme', () => {
    expect(getPlotEmoji('full_bloom', 'ballerina')).toBe('\u{1F33A}\u{1FA70}');
  });
});

// ---- buildGardenPlots ----

describe('buildGardenPlots', () => {
  const zeszyty = Array.from({ length: 18 }, (_, i) => {
    const n = i + 1;
    const stage = n <= 6 ? 1 : n <= 9 ? 2 : n <= 13 ? 4 : 5;
    return makeZeszyt(n, stage);
  });

  it('produces 18 plots', () => {
    const progressMap = new Map<number, CurriculumProgressRow>();
    const plots = buildGardenPlots(zeszyty, progressMap);
    expect(plots).toHaveLength(18);
  });

  it('marks unlocked plot at 57% as budding (AC1)', () => {
    const progressMap = new Map<number, CurriculumProgressRow>();
    progressMap.set(1, makeProgressRow(1, 57));
    const plots = buildGardenPlots(zeszyty, progressMap);
    const first = plots[0];
    expect(first).toBeDefined();
    expect(first?.plantStage).toBe('budding');
    expect(first?.graduatedPercent).toBe(57);
    expect(first?.isUnlocked).toBe(true);
  });

  it('marks locked zeszyty as empty and isUnlocked=false', () => {
    const progressMap = new Map<number, CurriculumProgressRow>();
    progressMap.set(1, makeProgressRow(1, 57));
    const plots = buildGardenPlots(zeszyty, progressMap);
    const second = plots[1];
    expect(second).toBeDefined();
    expect(second?.plantStage).toBe('empty');
    expect(second?.isUnlocked).toBe(false);
    expect(second?.graduatedPercent).toBe(0);
  });

  it('marks 100% plot as full_bloom (AC2)', () => {
    const progressMap = new Map<number, CurriculumProgressRow>();
    progressMap.set(3, makeProgressRow(3, 100));
    const plots = buildGardenPlots(zeszyty, progressMap);
    const third = plots[2];
    expect(third).toBeDefined();
    expect(third?.plantStage).toBe('full_bloom');
  });
});

// ---- buildStageMap ----

describe('buildStageMap', () => {
  it('only Z1 unlocked → Stage I current, rest locked (AC3)', () => {
    const stageMap = buildStageMap(1);
    expect(stageMap).toHaveLength(5);
    expect(stageMap[0]?.status).toBe('current');
    expect(stageMap[1]?.status).toBe('locked');
    expect(stageMap[2]?.status).toBe('locked');
    expect(stageMap[3]?.status).toBe('locked');
    expect(stageMap[4]?.status).toBe('locked');
  });

  it('Z7 unlocked → Stage I completed, Stage II current (AC3)', () => {
    const stageMap = buildStageMap(2);
    expect(stageMap[0]?.status).toBe('completed');
    expect(stageMap[1]?.status).toBe('current');
    expect(stageMap[2]?.status).toBe('locked');
    expect(stageMap[3]?.status).toBe('locked');
    expect(stageMap[4]?.status).toBe('locked');
  });

  it('Z10 unlocked → Stages I-III completed, Stage IV current', () => {
    const stageMap = buildStageMap(4);
    expect(stageMap[0]?.status).toBe('completed');
    expect(stageMap[1]?.status).toBe('completed');
    expect(stageMap[2]?.status).toBe('completed'); // Stage III auto-completes
    expect(stageMap[3]?.status).toBe('current');
    expect(stageMap[4]?.status).toBe('locked');
  });

  it('all stages completed when highest stage is 5', () => {
    const stageMap = buildStageMap(5);
    expect(stageMap[0]?.status).toBe('completed');
    expect(stageMap[1]?.status).toBe('completed');
    expect(stageMap[2]?.status).toBe('completed');
    expect(stageMap[3]?.status).toBe('completed');
    expect(stageMap[4]?.status).toBe('current');
  });

  it('has correct zeszyt ranges', () => {
    const stageMap = buildStageMap(1);
    expect(stageMap[0]?.zeszytRange).toEqual([1, 6]);
    expect(stageMap[1]?.zeszytRange).toEqual([7, 9]);
    expect(stageMap[2]?.zeszytRange).toEqual([0, 0]);
    expect(stageMap[3]?.zeszytRange).toEqual([10, 13]);
    expect(stageMap[4]?.zeszytRange).toEqual([14, 18]);
  });
});
