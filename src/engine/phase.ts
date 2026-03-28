import { State } from 'ts-fsrs';
import { CardType } from '@/types';
import type { CurriculumCard, TeachingPhase } from '@/types';
import { getArticulationHint } from '@/data/curriculum';
import { ROZUMIENIE_ENRICHMENTS } from '@/data/messages';

const PHASES_BY_STATE: Record<State, readonly TeachingPhase[]> = {
  [State.New]: ['powtarzanie', 'rozumienie', 'nazywanie'],
  [State.Learning]: ['rozumienie', 'nazywanie'],
  [State.Review]: ['nazywanie'],
  [State.Relearning]: ['powtarzanie', 'nazywanie'],
};

export function getPhasesForCard(
  fsrsState: State,
  cardType: CardType,
): readonly TeachingPhase[] {
  const phases = PHASES_BY_STATE[fsrsState];
  if (cardType === CardType.Sentence) {
    return phases.filter((p) => p !== 'rozumienie');
  }
  return phases;
}

let rozumienieEnrichmentIndex = -1;

export function getPowtarzanieHint(card: CurriculumCard): string {
  if (card.type === CardType.Sentence) {
    return `Przeczytaj głośno \u201E${card.frontText}\u201D i poproś córkę, żeby wskazywała palcem.`;
  }

  // Vowels: gesture description (existing behavior)
  if (card.type === CardType.Vowel) {
    let hint = `Powiedz głośno \u201E${card.frontText}\u201D i poproś córkę, żeby powtórzyła.`;
    if (card.gestDescription) {
      hint += `\nGest: ${card.gestDescription}`;
    }
    return hint;
  }

  // Words: scaffolding hint
  if (card.type === CardType.Word) {
    return (
      `Powiedz głośno \u201E${card.frontText}\u201D i poproś córkę, żeby powtórzyła.` +
      '\nJeśli ma trudność — zasłoń palcem jedną sylabę, poproś o przeczytanie drugiej, potem odsłoń.'
    );
  }

  // Closed syllables: letter-reversal note
  if (card.type === CardType.ClosedSyllable) {
    let hint = `Powiedz głośno \u201E${card.frontText}\u201D i poproś córkę, żeby powtórzyła.`;
    hint += '\nZwróć uwagę — litery zamieniły się miejscami w porównaniu z sylabą otwartą!';
    if (card.consonant) {
      const articulation = getArticulationHint(card.consonant);
      if (articulation) {
        hint += `\nArtykulacja: ${articulation}`;
      }
    }
    return hint;
  }

  // Syllable cards with consonant: show articulation hint
  let hint = `Powiedz przesadnie głośno \u201E${card.frontText}\u201D — dziecko powtarza.`;
  if (card.consonant) {
    const articulation = getArticulationHint(card.consonant);
    if (articulation) {
      hint += `\nArtykulacja: ${articulation}`;
    }
  }

  return hint;
}

export function getRozumienieHint(card: CurriculumCard): string {
  let hint = `Zapytaj: \u201EGdzie jest ${card.frontText}?\u201D Dziecko wskazuje właściwą odpowiedź.`;

  // Show enrichment suggestion roughly every 3rd card
  if (Math.random() < 0.33) {
    rozumienieEnrichmentIndex =
      (rozumienieEnrichmentIndex + 1) % ROZUMIENIE_ENRICHMENTS.length;
    const enrichment = ROZUMIENIE_ENRICHMENTS[rozumienieEnrichmentIndex];
    if (enrichment) {
      hint += `\n${enrichment}`;
    }
  }

  return hint;
}

export function getNazywanieHint(card: CurriculumCard): string {
  let hint = `Pokaż kartę i zapytaj: \u201ECo to jest?\u201D\nNie = nie wie / błędna odpowiedź\nTak = prawidłowa odpowiedź\nŁatwe! = odpowiada szybko i pewnie`;

  if (card.type === CardType.Word) {
    hint += '\nPrzy poprawnej odpowiedzi: „Brawo, sama przeczytałaś!"';
  }

  return hint;
}
