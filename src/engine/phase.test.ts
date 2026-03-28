import { describe, it, expect } from 'vitest';
import { State } from 'ts-fsrs';
import { CardType } from '@/types';
import type { CurriculumCard } from '@/types';
import { getPhasesForCard, getPowtarzanieHint, getRozumienieHint, getNazywanieHint } from './phase';

function makeCard(overrides: Partial<CurriculumCard> = {}): CurriculumCard {
  return {
    id: 'test-card',
    zeszyt: 1,
    stage: 1,
    type: CardType.OpenSyllable,
    frontText: 'PA',
    position: 1,
    ...overrides,
  };
}

describe('getPhasesForCard', () => {
  describe('F-005 acceptance criteria', () => {
    it('New card returns all 3 phases: powtarzanie, rozumienie, nazywanie', () => {
      const phases = getPhasesForCard(State.New, CardType.OpenSyllable);
      expect(phases).toEqual(['powtarzanie', 'rozumienie', 'nazywanie']);
    });

    it('Learning card returns 2 phases: rozumienie, nazywanie', () => {
      const phases = getPhasesForCard(State.Learning, CardType.OpenSyllable);
      expect(phases).toEqual(['rozumienie', 'nazywanie']);
    });

    it('Review card returns 1 phase: nazywanie', () => {
      const phases = getPhasesForCard(State.Review, CardType.OpenSyllable);
      expect(phases).toEqual(['nazywanie']);
    });

    it('Relearning card returns 2 phases: powtarzanie, nazywanie', () => {
      const phases = getPhasesForCard(State.Relearning, CardType.OpenSyllable);
      expect(phases).toEqual(['powtarzanie', 'nazywanie']);
    });
  });

  describe('sentence exception', () => {
    it('Sentence + New skips rozumienie: powtarzanie, nazywanie', () => {
      const phases = getPhasesForCard(State.New, CardType.Sentence);
      expect(phases).toEqual(['powtarzanie', 'nazywanie']);
    });

    it('Sentence + Learning returns only nazywanie', () => {
      const phases = getPhasesForCard(State.Learning, CardType.Sentence);
      expect(phases).toEqual(['nazywanie']);
    });

    it('Sentence + Relearning returns powtarzanie, nazywanie', () => {
      const phases = getPhasesForCard(State.Relearning, CardType.Sentence);
      expect(phases).toEqual(['powtarzanie', 'nazywanie']);
    });

    it('Sentence + Review returns only nazywanie', () => {
      const phases = getPhasesForCard(State.Review, CardType.Sentence);
      expect(phases).toEqual(['nazywanie']);
    });
  });

  describe('edge cases', () => {
    it('all 4 State values produce non-empty phase lists', () => {
      const states = [State.New, State.Learning, State.Review, State.Relearning];
      for (const state of states) {
        const phases = getPhasesForCard(state, CardType.OpenSyllable);
        expect(phases.length).toBeGreaterThan(0);
      }
    });

    it('all 11 CardType values produce non-empty phase lists for New state', () => {
      const types = Object.values(CardType);
      for (const type of types) {
        const phases = getPhasesForCard(State.New, type);
        expect(phases.length).toBeGreaterThan(0);
      }
    });

    it('phase order is always canonical (powtarzanie < rozumienie < nazywanie)', () => {
      const canonical = ['powtarzanie', 'rozumienie', 'nazywanie'] as const;
      const states = [State.New, State.Learning, State.Review, State.Relearning];
      const types = Object.values(CardType);

      for (const state of states) {
        for (const type of types) {
          const phases = getPhasesForCard(state, type);
          const indices = phases.map((p) => canonical.indexOf(p));
          for (let i = 1; i < indices.length; i++) {
            const prev = indices[i - 1];
            const curr = indices[i];
            if (prev !== undefined && curr !== undefined) {
              expect(curr).toBeGreaterThan(prev);
            }
          }
        }
      }
    });
  });
});

describe('getPowtarzanieHint', () => {
  it('vowel with gestDescription includes gesture', () => {
    const card = makeCard({
      type: CardType.Vowel,
      frontText: 'A',
      gestDescription: 'Usta szeroko otwarte, ręce rozłożone',
    });
    const hint = getPowtarzanieHint(card);
    expect(hint).toContain('Powiedz głośno');
    expect(hint).toContain('A');
    expect(hint).toContain('Gest: Usta szeroko otwarte, ręce rozłożone');
  });

  it('vowel without gestDescription produces generic hint', () => {
    const card = makeCard({
      type: CardType.Vowel,
      frontText: 'A',
    });
    const hint = getPowtarzanieHint(card);
    expect(hint).toContain('Powiedz głośno');
    expect(hint).toContain('A');
    expect(hint).not.toContain('Gest:');
  });

  it('open syllable produces hint with exaggerated pronunciation', () => {
    const card = makeCard({ frontText: 'PA', consonant: 'P' });
    const hint = getPowtarzanieHint(card);
    expect(hint).toContain('Powiedz przesadnie głośno');
    expect(hint).toContain('PA');
    expect(hint).toContain('dziecko powtarza');
    expect(hint).toContain('Artykulacja:');
  });

  it('sentence uses "przeczytaj" variant with finger-pointing instruction', () => {
    const card = makeCard({
      type: CardType.Sentence,
      frontText: 'MAMA JE',
    });
    const hint = getPowtarzanieHint(card);
    expect(hint).toContain('Przeczytaj głośno');
    expect(hint).toContain('MAMA JE');
    expect(hint).toContain('wskazywała palcem');
    expect(hint).not.toContain('Powiedz głośno');
  });

  describe('Phase 2 card types', () => {
    it('closed_syllable includes letter-reversal note and articulation', () => {
      const card = makeCard({
        type: CardType.ClosedSyllable,
        frontText: 'AP',
        consonant: 'P',
        isOpen: false,
      });
      const hint = getPowtarzanieHint(card);
      expect(hint).toContain('Powiedz głośno');
      expect(hint).toContain('AP');
      expect(hint).toContain('litery zamieniły się miejscami');
      expect(hint).toContain('Artykulacja:');
      expect(hint).not.toContain('Gest:');
    });

    it('digraph_syllable includes articulation hint', () => {
      const card = makeCard({
        type: CardType.DigraphSyllable,
        frontText: 'SZA',
        consonant: 'SZ',
        isOpen: true,
      });
      const hint = getPowtarzanieHint(card);
      expect(hint).toContain('Powiedz przesadnie głośno');
      expect(hint).toContain('SZA');
      expect(hint).toContain('Artykulacja:');
    });

    it('soft_consonant includes articulation hint', () => {
      const card = makeCard({
        type: CardType.SoftConsonant,
        frontText: 'SIA',
        consonant: 'SI',
        isOpen: true,
      });
      const hint = getPowtarzanieHint(card);
      expect(hint).toContain('Powiedz przesadnie głośno');
      expect(hint).toContain('SIA');
      expect(hint).toContain('Artykulacja:');
    });

    it('nasal_vowel produces hint without articulation (no consonant)', () => {
      const card = makeCard({
        type: CardType.NasalVowel,
        frontText: 'BĄ',
      });
      const hint = getPowtarzanieHint(card);
      expect(hint).toContain('Powiedz przesadnie głośno');
      expect(hint).toContain('BĄ');
    });

    it('all Phase 2 types produce non-empty hints', () => {
      const phase2Types = [
        { type: CardType.ClosedSyllable, text: 'AP' },
        { type: CardType.DigraphSyllable, text: 'SZA' },
        { type: CardType.SoftConsonant, text: 'SIA' },
        { type: CardType.NasalVowel, text: 'BĄ' },
        { type: CardType.Sentence, text: 'MAMA JE' },
      ] as const;

      for (const { type, text } of phase2Types) {
        const card = makeCard({ type, frontText: text });
        const hint = getPowtarzanieHint(card);
        expect(hint.length, `Hint for ${type} should be non-empty`).toBeGreaterThan(0);
      }
    });
  });

  describe('word card hints', () => {
    it('word card includes scaffolding hint', () => {
      const card = makeCard({ type: CardType.Word, frontText: 'MAMA' });
      const hint = getPowtarzanieHint(card);
      expect(hint).toContain('Powiedz głośno');
      expect(hint).toContain('MAMA');
      expect(hint).toContain('zasłoń palcem jedną sylabę');
    });
  });
});

describe('getRozumienieHint', () => {
  it('includes the card text in the question', () => {
    const card = makeCard({ frontText: 'PA' });
    const hint = getRozumienieHint(card);
    expect(hint).toContain('Gdzie jest PA');
    expect(hint).toContain('wskazuje właściwą odpowiedź');
  });
});

describe('getNazywanieHint', () => {
  it('includes rating guide', () => {
    const card = makeCard({ frontText: 'PA' });
    const hint = getNazywanieHint(card);
    expect(hint).toContain('Co to jest');
    expect(hint).toContain('Nie =');
    expect(hint).toContain('Tak =');
  });

  it('word card includes praise suggestion', () => {
    const card = makeCard({ type: CardType.Word, frontText: 'MAMA' });
    const hint = getNazywanieHint(card);
    expect(hint).toContain('Brawo, sama przeczytałaś');
  });

  it('non-word card does not include word-specific praise', () => {
    const card = makeCard({ type: CardType.OpenSyllable, frontText: 'PA' });
    const hint = getNazywanieHint(card);
    expect(hint).not.toContain('Brawo, sama przeczytałaś');
  });
});
