import type { CurriculumCard, Zeszyt } from '@/types';
import { ALL_ZESZYTY } from './zeszyty';

const cardsByZeszyt = new Map<number, readonly CurriculumCard[]>();
const cardById = new Map<string, CurriculumCard>();
const zeszytByNumber = new Map<number, Zeszyt>();

for (const zeszyt of ALL_ZESZYTY) {
  zeszytByNumber.set(zeszyt.number, zeszyt);
  cardsByZeszyt.set(zeszyt.number, zeszyt.cards);
  for (const card of zeszyt.cards) {
    cardById.set(card.id, card);
  }
}

export function getCardsByZeszyt(zeszytNumber: number): readonly CurriculumCard[] {
  return cardsByZeszyt.get(zeszytNumber) ?? [];
}

export function getNextNewCard(
  unlockedZeszyty: readonly number[],
  seenCardIds: ReadonlySet<string>,
): CurriculumCard | undefined {
  const sorted = [...unlockedZeszyty].sort((a, b) => a - b);
  for (const zeszytNum of sorted) {
    const cards = cardsByZeszyt.get(zeszytNum);
    if (!cards) continue;
    for (const card of cards) {
      if (!seenCardIds.has(card.id)) {
        return card;
      }
    }
  }
  return undefined;
}

export function getAllCards(): readonly CurriculumCard[] {
  const all: CurriculumCard[] = [];
  for (const zeszyt of ALL_ZESZYTY) {
    all.push(...zeszyt.cards);
  }
  return all;
}

export function getCardById(id: string): CurriculumCard | undefined {
  return cardById.get(id);
}

export function getZeszyt(zeszytNumber: number): Zeszyt | undefined {
  return zeszytByNumber.get(zeszytNumber);
}

export function getAllZeszyty(): readonly Zeszyt[] {
  return ALL_ZESZYTY;
}
