import { CardType } from '@/types';
import type { CurriculumCard, Zeszyt } from '@/types';
import {
  makeOpenSyllables,
  makeClosedSyllables,
  makeWordCards,
  makeSentenceCards,
  makeVowelComboCards,
  makeDigraphOpenSyllables,
  makeDigraphClosedSyllables,
  makeSoftConsonantCards,
  makeNasalVowelCards,
  DIGRAPH_VOWEL_PARADIGM,
  VOWEL_PARADIGM,
} from './factories';

// ============================================================
// Stage I — Vowels and first open syllables (Zeszyty 1-6)
// ============================================================

const ZESZYT_1_VOWELS: readonly CurriculumCard[] = [
  { id: 'z1-v-a', zeszyt: 1, stage: 1, type: CardType.Vowel, frontText: 'A', position: 1, gestDescription: 'Usta szeroko otwarte, ręce rozłożone' },
  { id: 'z1-v-u', zeszyt: 1, stage: 1, type: CardType.Vowel, frontText: 'U', position: 2, gestDescription: 'Usta zaokrąglone, ręce do przodu' },
  { id: 'z1-v-ó', zeszyt: 1, stage: 1, type: CardType.Vowel, frontText: 'Ó', position: 3, gestDescription: 'Usta jak U (ten sam dźwięk)' },
  { id: 'z1-v-i', zeszyt: 1, stage: 1, type: CardType.Vowel, frontText: 'I', position: 4, gestDescription: 'Usta rozciągnięte, palec w górę' },
  { id: 'z1-v-o', zeszyt: 1, stage: 1, type: CardType.Vowel, frontText: 'O', position: 5, gestDescription: 'Usta zaokrąglone, ręce w kółko' },
  { id: 'z1-v-e', zeszyt: 1, stage: 1, type: CardType.Vowel, frontText: 'E', position: 6, gestDescription: 'Usta lekko otwarte' },
  { id: 'z1-v-y', zeszyt: 1, stage: 1, type: CardType.Vowel, frontText: 'Y', position: 7, gestDescription: 'Usta rozciągnięte, ręce w górę' },
];

export const ZESZYT_1: Zeszyt = {
  number: 1,
  stage: 1,
  title: 'Samogłoski',
  cards: ZESZYT_1_VOWELS,
};

// --- Zeszyt 2: Onomatopoeia + Global Words ---

const ZESZYT_2_CARDS: readonly CurriculumCard[] = [
  { id: 'z2-on-mu', zeszyt: 2, stage: 1, type: CardType.Onomatopoeia, frontText: 'MU', position: 1 },
  { id: 'z2-on-be', zeszyt: 2, stage: 1, type: CardType.Onomatopoeia, frontText: 'BE', position: 2 },
  { id: 'z2-on-uhu', zeszyt: 2, stage: 1, type: CardType.Onomatopoeia, frontText: 'UHU', position: 3 },
  { id: 'z2-on-ku-ku', zeszyt: 2, stage: 1, type: CardType.Onomatopoeia, frontText: 'KU KU', position: 4 },
  { id: 'z2-on-miau', zeszyt: 2, stage: 1, type: CardType.Onomatopoeia, frontText: 'MIAU', position: 5 },
  { id: 'z2-on-pi-pi', zeszyt: 2, stage: 1, type: CardType.Onomatopoeia, frontText: 'PI PI', position: 6 },
  { id: 'z2-on-ka-ka', zeszyt: 2, stage: 1, type: CardType.Onomatopoeia, frontText: 'KA KA', position: 7 },
  { id: 'z2-on-me', zeszyt: 2, stage: 1, type: CardType.Onomatopoeia, frontText: 'ME', position: 8 },
  { id: 'z2-on-ko-ko', zeszyt: 2, stage: 1, type: CardType.Onomatopoeia, frontText: 'KO KO', position: 9 },
  { id: 'z2-on-hau-hau', zeszyt: 2, stage: 1, type: CardType.Onomatopoeia, frontText: 'HAU HAU', position: 10 },
  { id: 'z2-gw-mama', zeszyt: 2, stage: 1, type: CardType.GlobalWord, frontText: 'MAMA', position: 11 },
  { id: 'z2-gw-tata', zeszyt: 2, stage: 1, type: CardType.GlobalWord, frontText: 'TATA', position: 12 },
  { id: 'z2-gw-auto', zeszyt: 2, stage: 1, type: CardType.GlobalWord, frontText: 'AUTO', position: 13 },
  { id: 'z2-gw-nos', zeszyt: 2, stage: 1, type: CardType.GlobalWord, frontText: 'NOS', position: 14 },
  { id: 'z2-gw-oko', zeszyt: 2, stage: 1, type: CardType.GlobalWord, frontText: 'OKO', position: 15 },
  { id: 'z2-gw-stoi', zeszyt: 2, stage: 1, type: CardType.GlobalWord, frontText: 'STOI', position: 16 },
  { id: 'z2-gw-je', zeszyt: 2, stage: 1, type: CardType.GlobalWord, frontText: 'JE', position: 17 },
  { id: 'z2-gw-pije', zeszyt: 2, stage: 1, type: CardType.GlobalWord, frontText: 'PIJE', position: 18 },
  { id: 'z2-gw-dom', zeszyt: 2, stage: 1, type: CardType.GlobalWord, frontText: 'DOM', position: 19 },
  { id: 'z2-gw-kot', zeszyt: 2, stage: 1, type: CardType.GlobalWord, frontText: 'KOT', position: 20 },
];

export const ZESZYT_2: Zeszyt = {
  number: 2,
  stage: 1,
  title: 'Onomatopeje i wyrazy globalne',
  cards: ZESZYT_2_CARDS,
};

// --- Zeszyt 3: P, M ---

export const ZESZYT_3: Zeszyt = {
  number: 3,
  stage: 1,
  title: 'P, M',
  consonants: ['P', 'M'],
  cards: [
    ...makeOpenSyllables({ consonant: 'P', zeszyt: 3, stage: 1, startPosition: 1 }),
    ...makeOpenSyllables({ consonant: 'M', zeszyt: 3, stage: 1, startPosition: 8 }),
    ...makeWordCards({ words: ['MAMA', 'PAPA', 'MAPA', 'MAMY', 'PUMA', 'MUMY', 'MOPY'], zeszyt: 3, stage: 1, startPosition: 15 }),
  ],
};

// --- Zeszyt 4: L, B ---

export const ZESZYT_4: Zeszyt = {
  number: 4,
  stage: 1,
  title: 'L, B',
  consonants: ['L', 'B'],
  cards: [
    ...makeOpenSyllables({ consonant: 'L', zeszyt: 4, stage: 1, startPosition: 1 }),
    ...makeOpenSyllables({ consonant: 'B', zeszyt: 4, stage: 1, startPosition: 8 }),
    ...makeWordCards({ words: ['BABA', 'LALA', 'BULA', 'BALE', 'BYLE', 'POLO', 'LUBY', 'LUBI', 'BELA', 'POLA', 'MAŁA'], zeszyt: 4, stage: 1, startPosition: 15 }),
  ],
};

// --- Zeszyt 5: F, W ---

export const ZESZYT_5: Zeszyt = {
  number: 5,
  stage: 1,
  title: 'F, W',
  consonants: ['F', 'W'],
  cards: [
    ...makeOpenSyllables({ consonant: 'F', zeszyt: 5, stage: 1, startPosition: 1 }),
    ...makeOpenSyllables({ consonant: 'W', zeszyt: 5, stage: 1, startPosition: 8 }),
    ...makeWordCards({ words: ['FALA', 'WODA', 'SOFA', 'FOKA', 'WIFI', 'WATA', 'FAME', 'WAFEL', 'FIMY'], zeszyt: 5, stage: 1, startPosition: 15 }),
  ],
};

// --- Zeszyt 6: T, D ---

export const ZESZYT_6: Zeszyt = {
  number: 6,
  stage: 1,
  title: 'T, D',
  consonants: ['T', 'D'],
  cards: [
    ...makeOpenSyllables({ consonant: 'T', zeszyt: 6, stage: 1, startPosition: 1 }),
    ...makeOpenSyllables({ consonant: 'D', zeszyt: 6, stage: 1, startPosition: 8 }),
    ...makeWordCards({ words: ['TATA', 'DATA', 'DAMA', 'TAMA', 'MOTYL', 'DAWID', 'MODA', 'WATA', 'DYMY', 'BUTY'], zeszyt: 6, stage: 1, startPosition: 15 }),
  ],
};

// ============================================================
// Stage II — Expanding syllables into words (Zeszyty 7-9)
// ============================================================

// --- Zeszyt 7: S, Z + vowel combos ---

export const ZESZYT_7: Zeszyt = {
  number: 7,
  stage: 2,
  title: 'S, Z',
  consonants: ['S', 'Z'],
  cards: [
    ...makeOpenSyllables({ consonant: 'S', zeszyt: 7, stage: 2, startPosition: 1 }),
    ...makeOpenSyllables({ consonant: 'Z', zeszyt: 7, stage: 2, startPosition: 8 }),
    ...makeVowelComboCards({ combos: ['APA', 'OPO', 'UMU', 'AMA', 'ELE', 'OBO', 'IFI'], zeszyt: 7, stage: 2, startPosition: 15 }),
    ...makeWordCards({ words: ['SUMA', 'ZIMA', 'SOWA', 'ZŁOTO', 'ZAMEK', 'SALAMI', 'ZUPY', 'ZEBRA'], zeszyt: 7, stage: 2, startPosition: 22 }),
  ],
};

// --- Zeszyt 8: K, G + pseudowords ---

export const ZESZYT_8: Zeszyt = {
  number: 8,
  stage: 2,
  title: 'K, G',
  consonants: ['K', 'G'],
  cards: [
    ...makeOpenSyllables({ consonant: 'K', zeszyt: 8, stage: 2, startPosition: 1 }),
    ...makeOpenSyllables({ consonant: 'G', zeszyt: 8, stage: 2, startPosition: 8 }),
    ...makeWordCards({ words: ['PABA', 'MALA', 'FAWA', 'TADO', 'BUGA', 'KOME'], zeszyt: 8, stage: 2, startPosition: 15 }),
    ...makeWordCards({ words: ['KAWA', 'GUMA', 'KOGO', 'TOGA', 'KASA', 'WAGA', 'GALE', 'KUBY'], zeszyt: 8, stage: 2, startPosition: 21 }),
  ],
};

// --- Zeszyt 9: J, N + sentences ---

const ZESZYT_9_BASE_CARDS: readonly CurriculumCard[] = [
  ...makeOpenSyllables({ consonant: 'J', zeszyt: 9, stage: 2, startPosition: 1 }),
  ...makeOpenSyllables({ consonant: 'N', zeszyt: 9, stage: 2, startPosition: 8 }),
  ...makeSentenceCards({
    sentences: ['MAMA JE.', 'TATA PIJE.', 'BABA MA KOTA.', 'ONA STOI.', 'NOGA BOLI.'],
    zeszyt: 9,
    stage: 2,
    startPosition: 15,
  }),
];

// ============================================================
// Stage III — Closed syllables (integrated into Zeszyt 9)
// ============================================================

const BASIC_CONSONANTS = ['P', 'M', 'L', 'B', 'F', 'W', 'T', 'D', 'S', 'Z', 'K', 'G', 'J', 'N'] as const;

function buildClosedSyllables(): readonly CurriculumCard[] {
  const cards: CurriculumCard[] = [];
  let position = ZESZYT_9_BASE_CARDS.length + 1;
  for (const consonant of BASIC_CONSONANTS) {
    const syllables = makeClosedSyllables({
      consonant,
      zeszyt: 9,
      stage: 3,
      startPosition: position,
    });
    cards.push(...syllables);
    position += syllables.length;
  }
  return cards;
}

const STAGE_3_CLOSED_SYLLABLES = buildClosedSyllables();

export const ZESZYT_9: Zeszyt = {
  number: 9,
  stage: 2,
  title: 'J, N',
  consonants: ['J', 'N'],
  cards: [...ZESZYT_9_BASE_CARDS, ...STAGE_3_CLOSED_SYLLABLES],
};

// ============================================================
// Stage IV — Digraphs and Ł (Zeszyty 10-13)
// ============================================================

// --- Zeszyt 10: SZ, Ż, RZ ---

export const ZESZYT_10: Zeszyt = {
  number: 10,
  stage: 4,
  title: 'SZ, Ż, RZ',
  consonants: ['SZ', 'Ż', 'RZ'],
  cards: [
    ...makeDigraphOpenSyllables({ consonant: 'SZ', zeszyt: 10, stage: 4, startPosition: 1 }),
    ...makeDigraphClosedSyllables({ consonant: 'SZ', zeszyt: 10, stage: 4, startPosition: 7 }),
    ...makeDigraphOpenSyllables({ consonant: 'Ż', zeszyt: 10, stage: 4, startPosition: 13 }),
    ...makeDigraphClosedSyllables({ consonant: 'Ż', zeszyt: 10, stage: 4, startPosition: 19 }),
    ...makeDigraphOpenSyllables({ consonant: 'RZ', zeszyt: 10, stage: 4, startPosition: 25 }),
    ...makeDigraphClosedSyllables({ consonant: 'RZ', zeszyt: 10, stage: 4, startPosition: 31, vowels: DIGRAPH_VOWEL_PARADIGM.filter(v => v !== 'I') }),
    ...makeWordCards({
      words: ['SZAFA', 'ŻABA', 'RZEKA', 'SZKOŁA', 'ŻÓŁW', 'RZEPA', 'SZARY', 'ŻYTO'],
      zeszyt: 10,
      stage: 4,
      startPosition: 36,
    }),
  ],
};

// --- Zeszyt 11: C, DZ ---

export const ZESZYT_11: Zeszyt = {
  number: 11,
  stage: 4,
  title: 'C, DZ',
  consonants: ['C', 'DZ'],
  cards: [
    ...makeDigraphOpenSyllables({ consonant: 'C', zeszyt: 11, stage: 4, startPosition: 1 }),
    ...makeDigraphClosedSyllables({ consonant: 'C', zeszyt: 11, stage: 4, startPosition: 7 }),
    ...makeDigraphOpenSyllables({ consonant: 'DZ', zeszyt: 11, stage: 4, startPosition: 13 }),
    ...makeDigraphClosedSyllables({ consonant: 'DZ', zeszyt: 11, stage: 4, startPosition: 19 }),
    ...makeWordCards({
      words: ['CEBULA', 'DZWONEK', 'CYTRYNA', 'DZIECKO', 'CISZA', 'DZBAN'],
      zeszyt: 11,
      stage: 4,
      startPosition: 25,
    }),
  ],
};

// --- Zeszyt 12: Ł, CH, H ---
// Note: Ł gets full 7-vowel paradigm (including Ó), CH and H get 6 (no Ó)
// Spec only lists open syllables for Z12

export const ZESZYT_12: Zeszyt = {
  number: 12,
  stage: 4,
  title: 'Ł, CH, H',
  consonants: ['Ł', 'CH', 'H'],
  cards: [
    ...makeDigraphOpenSyllables({ consonant: 'Ł', zeszyt: 12, stage: 4, startPosition: 1, vowels: VOWEL_PARADIGM }),
    ...makeDigraphOpenSyllables({ consonant: 'CH', zeszyt: 12, stage: 4, startPosition: 8 }),
    ...makeDigraphOpenSyllables({ consonant: 'H', zeszyt: 12, stage: 4, startPosition: 14 }),
    ...makeWordCards({
      words: ['ŁAPA', 'CHATA', 'HALA', 'ŁYŻKA', 'CHLEB', 'HUŚTAWKA', 'ŁÓDKA', 'CHOINKA'],
      zeszyt: 12,
      stage: 4,
      startPosition: 20,
    }),
  ],
};

// --- Zeszyt 13: CZ, DŻ ---

export const ZESZYT_13: Zeszyt = {
  number: 13,
  stage: 4,
  title: 'CZ, DŻ',
  consonants: ['CZ', 'DŻ'],
  cards: [
    ...makeDigraphOpenSyllables({ consonant: 'CZ', zeszyt: 13, stage: 4, startPosition: 1 }),
    ...makeDigraphClosedSyllables({ consonant: 'CZ', zeszyt: 13, stage: 4, startPosition: 7 }),
    ...makeDigraphOpenSyllables({ consonant: 'DŻ', zeszyt: 13, stage: 4, startPosition: 13 }),
    ...makeDigraphClosedSyllables({ consonant: 'DŻ', zeszyt: 13, stage: 4, startPosition: 19 }),
    ...makeWordCards({
      words: ['CZAPKA', 'DŻUNGLA', 'CZYTAM', 'DŻEM', 'CZEKOLADA', 'DŻDŻOWNICA'],
      zeszyt: 13,
      stage: 4,
      startPosition: 25,
    }),
  ],
};

// ============================================================
// Stage V — Soft consonants, nasal vowels, reading (Z14-18)
// ============================================================

// --- Zeszyt 14: SI/Ś, ZI/Ź ---

export const ZESZYT_14: Zeszyt = {
  number: 14,
  stage: 5,
  title: 'SI/Ś, ZI/Ź',
  consonants: ['SI', 'Ś', 'ZI', 'Ź'],
  cards: [
    ...makeSoftConsonantCards({ consonant: 'SI', zeszyt: 14, stage: 5, startPosition: 1, syllables: ['SIA', 'SIO', 'SIU', 'SIE'], isOpen: true }),
    ...makeSoftConsonantCards({ consonant: 'Ś', zeszyt: 14, stage: 5, startPosition: 5, syllables: ['AŚ', 'OŚ', 'EŚ', 'UŚ'], isOpen: false }),
    ...makeSoftConsonantCards({ consonant: 'ZI', zeszyt: 14, stage: 5, startPosition: 9, syllables: ['ZIA', 'ZIO', 'ZIU', 'ZIE'], isOpen: true }),
    ...makeSoftConsonantCards({ consonant: 'Ź', zeszyt: 14, stage: 5, startPosition: 13, syllables: ['AŹ', 'OŹ', 'EŹ', 'UŹ'], isOpen: false }),
    ...makeWordCards({
      words: ['SIANO', 'ŹREBAK', 'SIEDEM', 'ZIARNO', 'ŚLIMAK', 'ŹRÓDŁO'],
      zeszyt: 14,
      stage: 5,
      startPosition: 17,
    }),
  ],
};

// --- Zeszyt 15: CI/Ć, DZI/DŹ ---

export const ZESZYT_15: Zeszyt = {
  number: 15,
  stage: 5,
  title: 'CI/Ć, DZI/DŹ',
  consonants: ['CI', 'Ć', 'DZI', 'DŹ'],
  cards: [
    ...makeSoftConsonantCards({ consonant: 'CI', zeszyt: 15, stage: 5, startPosition: 1, syllables: ['CIA', 'CIO', 'CIU', 'CIE'], isOpen: true }),
    ...makeSoftConsonantCards({ consonant: 'Ć', zeszyt: 15, stage: 5, startPosition: 5, syllables: ['AĆ', 'OĆ', 'EĆ', 'UĆ'], isOpen: false }),
    ...makeSoftConsonantCards({ consonant: 'DZI', zeszyt: 15, stage: 5, startPosition: 9, syllables: ['DZIA', 'DZIO', 'DZIU', 'DZIE'], isOpen: true }),
    ...makeSoftConsonantCards({ consonant: 'DŹ', zeszyt: 15, stage: 5, startPosition: 13, syllables: ['ADŹ', 'ODŹ', 'EDŹ', 'UDŹ'], isOpen: false }),
    ...makeWordCards({
      words: ['CIASTKO', 'DŹWIG', 'CIEPŁO', 'DZIECKO', 'ĆWICZENIE', 'DŹWIĘK'],
      zeszyt: 15,
      stage: 5,
      startPosition: 17,
    }),
  ],
};

// --- Zeszyt 16: NI/Ń, R ---

export const ZESZYT_16: Zeszyt = {
  number: 16,
  stage: 5,
  title: 'NI/Ń, R',
  consonants: ['NI', 'Ń', 'R'],
  cards: [
    ...makeSoftConsonantCards({ consonant: 'NI', zeszyt: 16, stage: 5, startPosition: 1, syllables: ['NIA', 'NIO', 'NIU', 'NIE'], isOpen: true }),
    ...makeSoftConsonantCards({ consonant: 'Ń', zeszyt: 16, stage: 5, startPosition: 5, syllables: ['AŃ', 'OŃ', 'EŃ', 'UŃ'], isOpen: false }),
    ...makeOpenSyllables({ consonant: 'R', zeszyt: 16, stage: 5, startPosition: 9 }),
    ...makeClosedSyllables({ consonant: 'R', zeszyt: 16, stage: 5, startPosition: 16 }),
    ...makeWordCards({
      words: ['RANO', 'NIEBO', 'KONIK', 'RYBA', 'ROWER', 'SŁOŃ'],
      zeszyt: 16,
      stage: 5,
      startPosition: 23,
    }),
  ],
};

// --- Zeszyt 17: Ą, Ę ---

const Z17_A_SYLLABLES = ['BĄ', 'MĄ', 'WĄ', 'SĄ', 'TĄ', 'DĄ', 'LĄ', 'KĄ', 'NĄ', 'GĄ'];
const Z17_E_SYLLABLES = ['BĘ', 'MĘ', 'WĘ', 'SĘ', 'TĘ', 'DĘ', 'LĘ', 'KĘ', 'NĘ', 'GĘ'];

export const ZESZYT_17: Zeszyt = {
  number: 17,
  stage: 5,
  title: 'Ą, Ę',
  cards: [
    ...makeNasalVowelCards({ zeszyt: 17, stage: 5, startPosition: 1, syllables: Z17_A_SYLLABLES }),
    ...makeNasalVowelCards({ zeszyt: 17, stage: 5, startPosition: 11, syllables: Z17_E_SYLLABLES }),
    ...makeWordCards({
      words: ['MĄKA', 'RĘKA', 'DĄŻY', 'TĘCZA', 'SĄSIAD', 'PĘKAĆ'],
      zeszyt: 17,
      stage: 5,
      startPosition: 21,
    }),
  ],
};

// --- Zeszyt 18: Independent reading ---

const Z18_SENTENCES = [
  'JAGODA I JANEK JADĄ NA WAKACJE.',
  'MAMA PAKUJE TORBY.',
  'TATA PROWADZI AUTO.',
  'JADĄ NAD JEZIORO.',
  'JANEK WIDZI DUŻY DOM.',
  'TO JEST DOMEK NAD WODĄ.',
  'JAGODA BIEGNIE DO OGRODU.',
  'W OGRODZIE ROSNĄ KWIATY.',
  'JANEK ŁOWI RYBY.',
  'JAGODA ZBIERA JAGODY.',
  'WIECZOREM JEDZĄ KOLACJĘ.',
  'MAMA CZYTA BAJKĘ.',
  'TATA GASI ŚWIATŁO.',
  'JAGODA I JANEK ZASYPIAJĄ.',
  'RANO WSTAJĄ WCZEŚNIE.',
  'IDĄ NA PLAŻĘ.',
  'BUDUJĄ ZAMEK Z PIASKU.',
  'SŁOŃCE ŚWIECI JASNO.',
  'TO BYŁY PIĘKNE WAKACJE.',
  'JAGODA I JANEK WRACAJĄ DO DOMU.',
];

export const ZESZYT_18: Zeszyt = {
  number: 18,
  stage: 5,
  title: 'Czytanie samodzielne',
  cards: makeSentenceCards({
    sentences: Z18_SENTENCES,
    zeszyt: 18,
    stage: 5,
    startPosition: 1,
  }),
};

// ============================================================
// All zeszyty export
// ============================================================

export const ALL_ZESZYTY: readonly Zeszyt[] = [
  ZESZYT_1,
  ZESZYT_2,
  ZESZYT_3,
  ZESZYT_4,
  ZESZYT_5,
  ZESZYT_6,
  ZESZYT_7,
  ZESZYT_8,
  ZESZYT_9,
  ZESZYT_10,
  ZESZYT_11,
  ZESZYT_12,
  ZESZYT_13,
  ZESZYT_14,
  ZESZYT_15,
  ZESZYT_16,
  ZESZYT_17,
  ZESZYT_18,
];
