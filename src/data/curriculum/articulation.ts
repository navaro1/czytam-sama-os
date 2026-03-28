// ---------------------------------------------------------------------------
// Consonant articulation hints and paired consonant mappings
// Based on Cieszynska "Kocham Czytac" forewords (zeszyty 1-5+)
// ---------------------------------------------------------------------------

/** Articulation guidance for each consonant, shown to the parent during Powtarzanie. */
export const CONSONANT_ARTICULATION: Readonly<Record<string, string>> = {
  // Stage I pairs (Z3-Z6)
  'P': 'Wargi sciśnięte, potem puszczamy powietrze — pa!',
  'M': 'Wargi razem, dźwięk przez nos — ma!',
  'L': 'Język podnosi się do góry i zagina — la!',
  'B': 'Nadęte policzki jak baloniki — ba!',
  'F': 'Górne zęby gryzą dolną wargę — fa!',
  'W': 'Jak F, ale głośniej — poczuj drganie gardła — wa!',
  'T': 'Język dotyka podniebienia za zębami — ta!',
  'D': 'Jak T, ale głośniej — poczuj drganie gardła — da!',
  // Stage II pairs (Z7-Z9)
  'S': 'Zęby razem, powietrze przepływa — sa!',
  'Z': 'Jak S, ale głośniej — poczuj drganie gardła — za!',
  'K': 'Tył języka dotyka podniebienia — ka!',
  'G': 'Jak K, ale głośniej — poczuj drganie gardła — ga!',
  'J': 'Język do przodu, usta uśmiechnięte — ja!',
  'N': 'Język dotyka podniebienia, dźwięk przez nos — na!',
  // Stage IV — digraphs (Z10-Z13)
  'SZ': 'Usta zaokrąglone, język cofnięty — sza!',
  'Ż': 'Jak SZ, ale głośniej — poczuj drganie gardła — ża!',
  'RZ': 'Jak SZ, ale głośniej — poczuj drganie gardła — rza!',
  'C': 'Zęby razem, szybki strzał powietrza — ca!',
  'DZ': 'Jak C, ale głośniej — dza!',
  'Ł': 'Wargi zaokrąglone, jak krótkie U — ła!',
  'CH': 'Powietrze przez gardło — cha!',
  'H': 'Powietrze przez gardło — ha!',
  'CZ': 'Usta zaokrąglone, strzał powietrza — cza!',
  'DŻ': 'Jak CZ, ale głośniej — dża!',
  // Stage V — soft consonants (Z14-Z16)
  'SI': 'Usta uśmiechnięte, delikatne S — sia!',
  'Ś': 'Usta uśmiechnięte, delikatne S — śa!',
  'ZI': 'Jak SI, ale głośniej — zia!',
  'Ź': 'Jak SI, ale głośniej — źa!',
  'CI': 'Delikatne C z uśmiechniętymi ustami — cia!',
  'Ć': 'Delikatne C z uśmiechniętymi ustami — ća!',
  'DZI': 'Jak CI, ale głośniej — dzia!',
  'DŹ': 'Jak CI, ale głośniej — dźa!',
  'NI': 'Środek języka dotyka podniebienia — nia!',
  'Ń': 'Środek języka dotyka podniebienia — ńa!',
  'R': 'Język wibruje za górnymi zębami — ra!',
};

/**
 * Paired consonants per zeszyt. The Cieszynska method teaches consonants in
 * voiced/voiceless or articulatory pairs — differentiating them is the key
 * learning mechanism. Used by distractor generation and hint enrichment.
 */
export const CONSONANT_PAIRS: Readonly<Record<string, string>> = {
  // Z3
  'P': 'M', 'M': 'P',
  // Z4
  'L': 'B', 'B': 'L',
  // Z5
  'F': 'W', 'W': 'F',
  // Z6
  'T': 'D', 'D': 'T',
  // Z7
  'S': 'Z', 'Z': 'S',
  // Z8
  'K': 'G', 'G': 'K',
  // Z9
  'J': 'N', 'N': 'J',
  // Z10
  'SZ': 'Ż', 'Ż': 'SZ',
  'RZ': 'SZ',
  // Z11
  'C': 'DZ', 'DZ': 'C',
  // Z13
  'CZ': 'DŻ', 'DŻ': 'CZ',
  // Z14
  'SI': 'ZI', 'ZI': 'SI',
  'Ś': 'Ź', 'Ź': 'Ś',
  // Z15
  'CI': 'DZI', 'DZI': 'CI',
  'Ć': 'DŹ', 'DŹ': 'Ć',
  // Z16 — NI/Ń and R don't have a direct pair within the same zeszyt
  'NI': 'Ń', 'Ń': 'NI',
};

export function getArticulationHint(consonant: string): string | undefined {
  return CONSONANT_ARTICULATION[consonant];
}

export function getPairedConsonant(consonant: string): string | undefined {
  return CONSONANT_PAIRS[consonant];
}
