// ---------------------------------------------------------------------------
// Garden Visualization Engine (F-009)
// Pure functions — zero React imports
// ---------------------------------------------------------------------------

import type { Zeszyt } from '@/types';
import type { CurriculumProgressRow } from '@/db/schema';

// ---- Types ----

export type PlantStage = 'empty' | 'seedling' | 'small_plant' | 'budding' | 'blooming' | 'full_bloom';
export type GardenTheme = 'unicorn' | 'ballerina';
export type StageStatus = 'completed' | 'current' | 'locked';

export interface GardenPlot {
  readonly zeszytNumber: number;
  readonly plantStage: PlantStage;
  readonly graduatedPercent: number;
  readonly isUnlocked: boolean;
}

export interface StageMapEntry {
  readonly stageNumber: number;
  readonly status: StageStatus;
  readonly zeszytRange: readonly [number, number];
}

export interface GardenData {
  readonly plots: readonly GardenPlot[];
  readonly stageMap: readonly StageMapEntry[];
}

// ---- Stage ranges ----

const STAGE_RANGES: readonly (readonly [number, number])[] = [
  [1, 6],   // Stage I
  [7, 9],   // Stage II
  [0, 0],   // Stage III (no zeszyty — embedded in Z9)
  [10, 13], // Stage IV
  [14, 18], // Stage V
];

// ---- Pure functions ----

export function getPlantStage(percent: number): PlantStage {
  if (percent <= 0) return 'empty';
  if (percent <= 25) return 'seedling';
  if (percent <= 50) return 'small_plant';
  if (percent <= 75) return 'budding';
  if (percent < 100) return 'blooming';
  return 'full_bloom';
}

const PLANT_EMOJIS: Record<PlantStage, string> = {
  empty: '',
  seedling: '\u{1F331}',     // 🌱
  small_plant: '\u{1F33F}',  // 🌿
  budding: '\u{1FAB4}',      // 🪴
  blooming: '\u{1F338}',     // 🌸
  full_bloom: '\u{1F33A}',   // 🌺
};

const FULL_BLOOM_DECORATION: Record<GardenTheme, string> = {
  unicorn: '\u{1F984}',   // 🦄
  ballerina: '\u{1FA70}',  // 🩰
};

export function getPlotEmoji(stage: PlantStage, theme: GardenTheme): string {
  if (stage === 'full_bloom') {
    return `${PLANT_EMOJIS.full_bloom}${FULL_BLOOM_DECORATION[theme]}`;
  }
  return PLANT_EMOJIS[stage];
}

export function buildGardenPlots(
  zeszyty: readonly Zeszyt[],
  progressMap: ReadonlyMap<number, CurriculumProgressRow>,
): readonly GardenPlot[] {
  return zeszyty.map((z) => {
    const progress = progressMap.get(z.number);
    const isUnlocked = progress !== undefined && progress.unlocked === 1;
    const graduatedPercent = isUnlocked ? progress.graduated_percent : 0;
    return {
      zeszytNumber: z.number,
      plantStage: isUnlocked ? getPlantStage(graduatedPercent) : 'empty',
      graduatedPercent,
      isUnlocked,
    };
  });
}

export function buildStageMap(
  highestUnlockedZeszytStage: number,
): readonly StageMapEntry[] {
  return STAGE_RANGES.map((range, i) => {
    const stageNumber = i + 1;
    let status: StageStatus;
    if (stageNumber < highestUnlockedZeszytStage) {
      status = 'completed';
    } else if (stageNumber === highestUnlockedZeszytStage) {
      status = 'current';
    } else {
      // Stage III (no zeszyty) is locked by default, but completes
      // when Stage IV begins (highestUnlocked >= 4 means stage 3 < 4 → completed)
      status = 'locked';
    }
    return {
      stageNumber,
      status,
      zeszytRange: range,
    };
  });
}

export function buildGardenData(
  zeszyty: readonly Zeszyt[],
  progressMap: ReadonlyMap<number, CurriculumProgressRow>,
  highestUnlockedZeszytStage: number,
): GardenData {
  return {
    plots: buildGardenPlots(zeszyty, progressMap),
    stageMap: buildStageMap(highestUnlockedZeszytStage),
  };
}
