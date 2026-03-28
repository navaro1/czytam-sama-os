// ---------------------------------------------------------------------------
// Centralized Polish UI strings
// ---------------------------------------------------------------------------

export const ONBOARDING = {
  welcomeTitle: 'Witaj w sama-czytam!',
  welcomeSubtitle: 'Nauka czytania krok po kroku',
  namePrompt: 'Jak masz na imię?',
  namePlaceholder: 'Wpisz imię...',
  tutorialTitle: 'Jak to działa?',
  tutorialItems: [
    'Każda sesja trwa około 5 minut — krótko i skutecznie.',
    'Każda karta ma 3 fazy: powtarzanie, rozumienie i nazywanie.',
    'Oceniaj odpowiedzi: Nie, Tak lub Łatwe! — bez stresu.',
  ],
  readyTitle: 'Gotowi? Zaczynamy!',
  nextButton: 'Dalej',
  skipButton: 'Pomiń',
  startButton: 'Zaczynamy!',
} as const;

export function formatGreeting(name: string): string {
  return name ? `Cześć, ${name}!` : 'sama-czytam';
}

// ---------------------------------------------------------------------------
// Settings (F-013)
// ---------------------------------------------------------------------------

export const SETTINGS = {
  title: 'Ustawienia',
  childNameLabel: 'Imię dziecka',
  childNamePlaceholder: 'Wpisz imię...',
  newCardsLabel: 'Nowe karty na sesję',
  maxCardsLabel: 'Maks. kart na sesję',
  sessionTimeLabel: 'Czas sesji (minuty)',
  soundEffectsLabel: 'Efekty dźwiękowe',
  resetOnboardingButton: 'Powtórz samouczek',
  resetOnboardingConfirm: 'Na pewno chcesz powtórzyć samouczek?',
  backButton: 'Wróć',
  progressionSection: 'Postępy w programie',
  profileSection: 'Profil',
  switchProfileButton: 'Zmień profil',
  addProfileButton: 'Dodaj profil',
  deleteProfileButton: 'Usuń profil',
  deleteProfileConfirm: 'Na pewno chcesz usunąć ten profil? Wszystkie dane nauki zostaną utracone.',
} as const;

// ---------------------------------------------------------------------------
// Session End (F-010)
// ---------------------------------------------------------------------------

const SESSION_END_CELEBRATIONS = [
  'Świetna robota!',
  'Wspaniale!',
  'Super praca!',
  'Brawo!',
  'Fantastycznie!',
  'Dobra robota!',
  'Rewelacyjnie!',
  'Było super!',
] as const;

function pluralizeCards(count: number): string {
  if (count === 1) return '1 kartę';
  if (count >= 2 && count <= 4) return `${count} karty`;
  return `${count} kart`;
}

function pluralizeNewCards(count: number): string {
  if (count === 1) return '1 nowa karta';
  if (count >= 2 && count <= 4) return `${count} nowe karty`;
  return `${count} nowych kart`;
}

export const SESSION_END = {
  celebrations: SESSION_END_CELEBRATIONS,
  cardCountTemplate: (count: number): string =>
    `Przećwiczyłeś ${pluralizeCards(count)}!`,
  newCardsTemplate: (count: number): string =>
    `W tym ${pluralizeNewCards(count)}!`,
  stickerEarned: 'Zdobyłeś nową naklejkę!',
  doneButton: 'Gotowe',
} as const;

// ---------------------------------------------------------------------------
// Offline Suggestions (F-010)
// ---------------------------------------------------------------------------

const SUGGESTION_TEMPLATES = [
  (syllables: string): string =>
    `Poszukajcie razem liter ${syllables} na opakowaniach w kuchni!`,
  (syllables: string): string =>
    `Napiszcie razem ${syllables} palcem na piasku lub mące!`,
  (syllables: string): string =>
    `Poukładajcie z klocków litery ${syllables}!`,
  (syllables: string): string =>
    `Poszukajcie ${syllables} w tytułach książek na półce!`,
  (syllables: string): string =>
    `Narysujcie razem duże ${syllables} kredkami na kartce!`,
] as const;

export const OFFLINE_SUGGESTIONS = {
  templates: SUGGESTION_TEMPLATES,
  fallback: 'Poszukajcie razem liter na opakowaniach w kuchni!',
} as const;

// ---------------------------------------------------------------------------
// Profiles (Multi-Profile)
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Growth Mindset Feedback (F-025)
// ---------------------------------------------------------------------------

export const CORRECT_FEEDBACK = [
  'Dobrze!',
  'Super!',
  'Tak!',
  'Brawo!',
  'Świetnie!',
  'Właśnie tak!',
  'Doskonale!',
  'O, znasz to!',
] as const;

export const INCORRECT_FEEDBACK = [
  'Spróbujmy razem!',
  'Nic nie szkodzi!',
  'Poćwiczymy jeszcze!',
  'To trudna sylaba!',
  'Razem damy radę!',
  'Jeszcze raz!',
  'Prawie!',
  'Pomogę Ci!',
] as const;

type FeedbackType = 'correct' | 'incorrect' | 'session_end';

const lastIndices: Record<FeedbackType, number> = {
  correct: -1,
  incorrect: -1,
  session_end: -1,
};

function getPool(type: FeedbackType): readonly string[] {
  if (type === 'correct') return CORRECT_FEEDBACK;
  if (type === 'incorrect') return INCORRECT_FEEDBACK;
  return SESSION_END_CELEBRATIONS;
}

export function getRandomFeedback(type: FeedbackType): string {
  const pool = getPool(type);
  let idx = Math.floor(Math.random() * pool.length);
  if (pool.length > 1 && idx === lastIndices[type]) {
    idx = (idx + 1) % pool.length;
  }
  lastIndices[type] = idx;
  return pool[idx] ?? pool[0] ?? '';
}

// ---------------------------------------------------------------------------
// Progression (F-008)
// ---------------------------------------------------------------------------

export const PROGRESSION = {
  readinessMessage: (name: string, zeszytNum: number): string =>
    `${name} — pora na Zeszyt ${zeszytNum}! 🌱`,
  unlockButton: (zeszytNum: number): string =>
    `Odblokuj Zeszyt ${zeszytNum}`,
  noNewCardsHint: 'Brak nowych kart. Odblokuj kolejny zeszyt, aby kontynuować naukę!',
} as const;

// ---------------------------------------------------------------------------
// Profiles (Multi-Profile)
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Garden (F-009)
// ---------------------------------------------------------------------------

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V'] as const;

function toRoman(n: number): string {
  return ROMAN_NUMERALS[n - 1] ?? String(n);
}

export const GARDEN = {
  title: 'Ogród',
  backButton: 'Wróć',
  stageLabel: (n: number): string => `Etap ${toRoman(n)}`,
  stageCompleted: 'Ukończony',
  stageCurrent: 'Teraz',
  stageLocked: 'Zablokowany',
  plantLabels: {
    empty: 'Pusta ziemia',
    seedling: 'Kiełek',
    small_plant: 'Mała roślina',
    budding: 'Duża roślina z pąkami',
    blooming: 'Kwitnąca roślina',
    full_bloom: 'Pełny rozkwit!',
  },
} as const;

// ---------------------------------------------------------------------------
// Dashboard (F-014)
// ---------------------------------------------------------------------------

export const DASHBOARD = {
  title: 'Postępy i statystyki',
  backButton: 'Wróć',
  sessionHistoryTitle: 'Historia sesji',
  sessionHistoryEmpty: 'Brak ukończonych sesji.',
  sessionDate: 'Data',
  sessionDuration: 'Czas',
  sessionCards: 'Karty',
  sessionCorrect: '% poprawnych',
  progressChartTitle: 'Postęp nauki',
  progressChartEmpty: 'Za mało danych do wykresu.',
  progressChartLabel: 'Wykres postępu nauki — opanowane karty w czasie',
  zeszytStatsTitle: 'Postępy w zeszytach',
  zeszytStatsEmpty: 'Brak danych o zeszytach.',
  zeszytHeader: 'Zeszyt',
  zeszytCompletion: 'Ukończone',
  zeszytStability: 'Stabilność',
  difficultCardsTitle: 'Trudne karty',
  difficultCardsEmpty: 'Brak trudnych kart — świetna robota!',
  difficultCardText: 'Karta',
  difficultCardStability: 'Stabilność',
  difficultCardLapses: 'Powroty',
  durationMinutes: (min: number): string => `${min} min`,
} as const;

// ---------------------------------------------------------------------------
// Settings Phase 2 (F-013)
// ---------------------------------------------------------------------------

export const SETTINGS_PHASE2 = {
  dashboardLink: 'Postępy i statystyki',
  gardenThemeLabel: 'Motyw ogrodu',
  gardenThemeUnicorn: 'Jednorożec',
  gardenThemeBallerina: 'Baletnica',
  stickerSection: 'Naklejki',
  stickerCount: (count: number): string => `Zebrane naklejki: ${count}`,
  stickerResetButton: 'Wyzeruj naklejki',
  stickerResetConfirm: 'Na pewno chcesz wyzerować wszystkie naklejki?',
  zeszytManagementTitle: 'Zarządzanie zeszytami',
  zeszytLocked: 'Zablokowany',
  zeszytUnlocked: 'Odblokowany',
  zeszytUnlockButton: (n: number): string => `Odblokuj Zeszyt ${n}`,
} as const;

// ---------------------------------------------------------------------------
// Sticker Emojis (varied sticker visuals)
// ---------------------------------------------------------------------------

const STICKER_EMOJIS = [
  // original 40 (preserve order for existing users)
  '⭐', '🌟', '🌈', '🦋', '🐬', '🌻', '🎈', '🦄',
  '🐢', '🌸', '🍀', '🐝', '🎨', '🐙', '🦊', '🍓',
  '🐳', '🌺', '🦜', '🍉', '🐞', '🎵', '🦩', '🍒',
  '🐧', '🌷', '🦁', '🍭', '🐠', '🎪', '🦋', '🍊',
  '🐨', '🌼', '🦚', '🍇', '🐌', '🎠', '🦉', '🍎',
  // additional ~100, pre-shuffled so consecutive stickers feel varied
  '🏰', '🐼', '🚀', '💃', '🦕', '🌵', '🎸', '⚽',
  '🐶', '🔮', '❄️', '🦒', '🧁', '⛵', '🧚', '💜',
  '🐮', '🔭', '🎯', '🐊', '🌴', '🎹', '🦈', '👸',
  '☀️', '🐱', '🏆', '🌊', '🦖', '🍩', '🚂', '🤖',
  '🐰', '💫', '🎭', '🐻', '🦦', '🗼', '💙', '🪁',
  '🐷', '🛸', '🎬', '🦘', '🐸', '⛺', '❤️', '🛹',
  '🐹', '🌍', '🖍️', '🦓', '🦔', '🏠', '💚', '🤸',
  '🐔', '🌙', '🏀', '🐺', '🦎', '🎡', '💛', '🎁',
  '🐴', '✨', '🧙', '🦭', '🌋', '🗽', '🧡', '👑',
  '🪐', '🐟', '🦸', '🐿️', '🦴', '🚗', '🫧', '💎',
  '🌌', '🧜', '🐘', '🍰', '🐉', '🏎️', '⚡', '🎀',
  '👽', '🤴', '🦥', '🚁', '☃️', '🔥', '🪄', '💡',
  '🦑', '🐾', '🦇', '🐵', '🦃', '🔬', '🧪', '🧭',
  '💧', '⛅', '🛶',
  // 100 more unique, pre-shuffled
  '🦩', '🎲', '🐕', '🌮', '🛷', '🧸', '🦢', '🎺',
  '🍕', '🐑', '🏹', '🦞', '🧊', '🎻', '🐓', '🌽',
  '🦝', '🎿', '🍌', '🐋', '🏵️', '🛤️', '🧶', '🦨',
  '🍦', '🐎', '⛷️', '🪸', '🎤', '🦫', '🌶️', '🏄',
  '🐜', '🍋', '🦬', '🛥️', '🧩', '🌰', '🎷', '🦙',
  '🍪', '🐈', '⛸️', '🪻', '🎠', '🦡', '🌲', '🏊',
  '🐛', '🍑', '🦣', '🚜', '🧳', '🌾', '🎺', '🦌',
  '🍫', '🐐', '🏋️', '🪷', '🎧', '🦫', '🌿', '🚲',
  '🐚', '🍈', '🦏', '⛳', '🧵', '🏕️', '🎩', '🦧',
  '🍍', '🐄', '🤿', '🪵', '🥁', '🦤', '🌱', '🛻',
  '🐁', '🍐', '🦅', '🏖️', '🧲', '🪺', '🎪', '🦛',
  '🍯', '🐏', '🤹', '🪴', '🥇', '🦜', '🏝️', '🚌',
  '🐇', '🍠', '🦂', '🎑',
  // MOAR — 200 more unique, shuffled
  '🫎', '🪬', '🥥', '🛩️', '🧃', '🪶', '🥨', '🦮',
  '🎋', '🐳', '🥝', '⛰️', '🪘', '🦭', '🥐', '🚟',
  '🧁', '🪹', '🥭', '🛬', '🧂', '🪿', '🥯', '🦯',
  '🎍', '🫏', '🥑', '🏔️', '🪗', '🫛', '🥖', '🚠',
  '🪈', '🦬', '🥒', '⛱️', '🧄', '🪽', '🥞', '🚡',
  '🎐', '🫐', '🥕', '🏜️', '🪕', '🦩', '🥜', '🚢',
  '🧅', '🪱', '🥦', '⛲', '🪆', '🫑', '🥧', '🚤',
  '🎏', '🐺', '🥬', '🏞️', '🪃', '🦚', '🥮', '🚂',
  '🧇', '🪰', '🥗', '⛽', '🪡', '🫒', '🥫', '🚎',
  '🎃', '🦤', '🥟', '🏟️', '🪢', '🫓', '🥘', '🚐',
  '🧈', '🪲', '🥙', '⛪', '🪠', '🫔', '🥡', '🚑',
  '🪩', '🦪', '🥠', '🏛️', '🪤', '🫕', '🥣', '🚒',
  '🪮', '🐪', '🥤', '🕌', '🪥', '🫖', '🥪', '🚓',
  '🎗️', '🦫', '🥢', '🕍', '🪦', '🫗', '🥫', '🚔',
  '🎙️', '🦟', '🫘', '🕋', '🪧', '🫙', '🥮', '🚕',
  '🎚️', '🦠', '🥝', '🗻', '🪨', '🫚', '🥯', '🚖',
  '🧿', '🦡', '🫘', '🗼', '🪩', '🫠', '🥨', '🚗',
  '🪭', '🦆', '🫑', '🗿', '🪪', '🫡', '🥦', '🛺',
  '🪯', '🦈', '🫒', '🏗️', '🪫', '🫢', '🥕', '🛵',
  '🧊', '🦑', '🫓', '🏘️', '🪬', '🫣', '🥔', '🛴',
  '🧋', '🦐', '🫔', '🏙️', '🪭', '🫤', '🥐', '🛼',
  '🧉', '🦀', '🫕', '🏚️', '🪮', '🫥', '🥑', '🛞',
  '🧆', '🪼', '🫖', '🏛️', '🪯', '🫦', '🥒', '🛟',
  '🧃', '🪽', '🫗', '🏜️', '🪰', '🫧', '🥓', '🛝',
  '🧁', '🪾', '🫙', '🏝️', '🪱', '🫨', '🥚', '🛳️',
] as const;

/** Pick a sticker emoji deterministically by index (modulo array length). */
export function getStickerEmoji(index: number): string {
  return STICKER_EMOJIS[index % STICKER_EMOJIS.length]!;
}

// ---------------------------------------------------------------------------
// Streak (F-021)
// ---------------------------------------------------------------------------

export const DAILY_PROGRESS = {
  notDone: 'Dziś jeszcze nie ćwiczyliśmy',
  done: (sessions: number, cards: number): string => {
    const sessionText = sessions === 1 ? '1 sesja'
      : sessions >= 2 && sessions <= 4 ? `${sessions} sesje`
      : `${sessions} sesji`;
    const cardText = cards === 1 ? '1 karta'
      : (cards % 10 >= 2 && cards % 10 <= 4 && !(cards % 100 >= 12 && cards % 100 <= 14))
        ? `${cards} karty`
      : `${cards} kart`;
    return `Dziś: ${sessionText}, ${cardText}`;
  },
} as const;

export const STREAK = {
  milestones: {
    7: 'Tydzień ćwiczeń!',
    14: 'Dwa tygodnie ćwiczeń!',
    30: 'Miesiąc ćwiczeń!',
    60: 'Dwa miesiące ćwiczeń!',
    90: 'Trzy miesiące ćwiczeń!',
  } as Record<number, string>,
} as const;

// ---------------------------------------------------------------------------
// Stuck Cards (F-023)
// ---------------------------------------------------------------------------

export const STUCK_CARDS = {
  title: 'Utknięte karty',
  empty: 'Brak utkniętych kart — świetna robota!',
  helpText: 'Te karty wymagają innego podejścia. Spróbuj kontekstu (wyraz, obrazek, gra fizyczna).',
  suspendButton: 'Wstrzymaj',
  resetButton: 'Resetuj',
  suspendedBadge: 'Wstrzymana',
  cardHeader: 'Karta',
  stabilityHeader: 'Stabilność',
  lapsesHeader: 'Powroty',
  actionsHeader: 'Akcje',
} as const;

// ---------------------------------------------------------------------------
// Optimization (F-016)
// ---------------------------------------------------------------------------

export const OPTIMIZATION = {
  title: 'Optymalizacja algorytmu',
  button: 'Optymalizuj parametry',
  notEnoughData: (count: number): string =>
    `Potrzeba co najmniej 500 powtórek do optymalizacji (obecnie: ${count}).`,
  notSupported: 'Optymalizacja nie jest dostępna w tej przeglądarce.',
  inProgress: 'Trwa optymalizacja...',
  progressLabel: 'Postęp optymalizacji',
  completed: 'Optymalizacja zakończona!',
  significantChange: 'Wykryto istotne zmiany w parametrach.',
  noSignificantChange: 'Parametry są podobne do obecnych.',
  accept: 'Zastosuj',
  reject: 'Odrzuć',
  accepted: 'Nowe parametry zostały zastosowane.',
  rejected: 'Parametry nie zostały zmienione.',
  cancelButton: 'Anuluj',
} as const;

export const PROFILES = {
  pickerTitle: 'Kto czyta?',
  addProfile: 'Dodaj profil',
  createButton: 'Utwórz',
  cancelButton: 'Anuluj',
  nameLabel: 'Imię',
  namePlaceholder: 'Wpisz imię...',
  deleteConfirm: 'Na pewno chcesz usunąć ten profil?',
} as const;

// ---------------------------------------------------------------------------
// Streak display helper
// ---------------------------------------------------------------------------

export function pluralizeDays(count: number): string {
  if (count === 1) return '1 dzień';
  return `${count} dni`;
}

// ---------------------------------------------------------------------------
// Card state labels (for TeachingCycleController)
// ---------------------------------------------------------------------------

export const CARD_STATE_LABELS = {
  0: 'Nowa karta',
  1: 'W nauce',
  2: 'Powtórka',
  3: 'Ponowna nauka',
} as const;

// ---------------------------------------------------------------------------
// Per-zeszyt teaching guidance (shown when parent unlocks a new zeszyt)
// ---------------------------------------------------------------------------

export const ZESZYT_GUIDANCE: Readonly<Record<number, string>> = {
  1: 'Samogłoski! Pokazuj gesty z opisów przy każdej literze. Dziecko powtarza dźwięk i gest.',
  2: 'Onomatopeje — wyrażenia dźwiękonaśladowcze. Dziecko rozpoznaje je globalnie, jak całe obrazki.',
  3: 'Pierwsze sylaby otwarte z P i M. Przesadnie wymawiaj każdą sylabę. Po nauce P i M osobno — mieszaj je w rozumieniu!',
  4: 'B jak baloniki (nadęte policzki!) i L (język do góry). Grajcie w Piotrusia karteczkami z sylabami.',
  5: 'F (zęby gryzą wargę) i W (jak F, ale głośniej). Zachęcaj do samodzielnego czytania wyrazów.',
  6: 'T i D — różnica tylko w głośności. Zwróć uwagę na sylaby zamknięte — litery zamieniły się miejscami!',
  7: 'S i Z — zęby razem, powietrze przepływa. Poćwiczcie łączenie samogłosek (APA, OPO...).',
  8: 'K i G — tył języka pracuje. Mieszaj sylaby nowych i starych spółgłosek w rozumieniu.',
  9: 'J i N — ostatnie spółgłoski podstawowe. Pierwsze zdania! Dziecko czyta palcem pod tekstem.',
  10: 'SZ, Ż i RZ — usta zaokrąglone, język cofnięty. Ćwicz różnicę: SZ cicho, Ż głośno.',
  11: 'C i DZ — szybki strzał powietrza. C cicho, DZ głośno — poczuj drganie gardła.',
  12: 'Ł, CH i H — Ł to krótkie U z wargami. CH i H brzmią tak samo.',
  13: 'CZ i DŻ — usta zaokrąglone jak przy SZ. Różnica: CZ cicho, DŻ głośno.',
  14: 'SI/Ś i ZI/Ź — delikatne, miękkie dźwięki z uśmiechniętymi ustami.',
  15: 'CI/Ć i DZI/DŹ — miękkie odpowiedniki C i DZ. Usta uśmiechnięte.',
  16: 'NI/Ń i R — środek języka pracuje przy Ń, czubek wibruje przy R.',
  17: 'Ą i Ę — samogłoski nosowe. Powietrze idzie częściowo przez nos.',
  18: 'Czytanie samodzielne! Dziecko czyta całe zdania. Pomagaj tylko gdy poprosi.',
};

// ---------------------------------------------------------------------------
// Teaching technique tips (rotated per session, shown in parent hint area)
// ---------------------------------------------------------------------------

export const TEACHING_TIPS = [
  'Zamieńcie się rolami — niech dziecko pyta, a Ty wskazujesz!',
  'Udawaj niepewność przy wyborze — poproś dziecko o pomoc!',
  'Pochwal wysiłek: „Widzę, że się starasz!"',
  'Jeśli trudność z wyrazem — zasłoń jedną sylabę palcem.',
  'Zróbcie krótką przerwę na rozmowę o obrazku.',
  'Dorosły powinien najczęściej PRZEGRYWAĆ w grach z sylabami!',
  'Czytaj przesadnie głośno i wyraźnie — dziecko naśladuje.',
  'Po sesji poszukajcie poznanych sylab na opakowaniach w kuchni!',
] as const;

export function getTeachingTip(sessionIndex: number): string {
  return TEACHING_TIPS[sessionIndex % TEACHING_TIPS.length] ?? TEACHING_TIPS[0]!;
}

// ---------------------------------------------------------------------------
// Rozumienie enrichment suggestions (shown occasionally during Rozumienie)
// ---------------------------------------------------------------------------

export const ROZUMIENIE_ENRICHMENTS = [
  'Spróbujcie zamiany ról — niech dziecko pyta Ciebie!',
  'Udawaj wahanie przy wyborze — poproś dziecko o pomoc!',
  'Wskazuj palcem i mów: „Hmm, czy to tu?" — dziecko Cię poprawia.',
] as const;

export function getZeszytGuidance(zeszytNumber: number): string | undefined {
  return ZESZYT_GUIDANCE[zeszytNumber];
}
