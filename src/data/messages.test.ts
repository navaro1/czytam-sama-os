import { describe, it, expect } from 'vitest';
import {
  CORRECT_FEEDBACK,
  INCORRECT_FEEDBACK,
  SESSION_END,
  getRandomFeedback,
} from './messages';

const ABILITY_PRAISE_WORDS = ['mądra', 'mądry', 'zdolne', 'zdolny', 'zdolna', 'inteligentna', 'inteligentny', 'geniusz'];
const NEGATIVE_WORDS = ['źle', 'niepoprawnie', 'błąd', 'nie!'];

describe('Feedback message pools (F-025)', () => {
  it('correct pool has at least 8 messages', () => {
    expect(CORRECT_FEEDBACK.length).toBeGreaterThanOrEqual(8);
  });

  it('incorrect pool has at least 8 messages', () => {
    expect(INCORRECT_FEEDBACK.length).toBeGreaterThanOrEqual(8);
  });

  it('session-end pool has at least 8 messages', () => {
    expect(SESSION_END.celebrations.length).toBeGreaterThanOrEqual(8);
  });

  it('correct pool contains no ability-praise words', () => {
    for (const msg of CORRECT_FEEDBACK) {
      const lower = msg.toLowerCase();
      for (const word of ABILITY_PRAISE_WORDS) {
        expect(lower).not.toContain(word);
      }
    }
  });

  it('incorrect pool contains no ability-praise words', () => {
    for (const msg of INCORRECT_FEEDBACK) {
      const lower = msg.toLowerCase();
      for (const word of ABILITY_PRAISE_WORDS) {
        expect(lower).not.toContain(word);
      }
    }
  });

  it('session-end pool contains no ability-praise words', () => {
    for (const msg of SESSION_END.celebrations) {
      const lower = msg.toLowerCase();
      for (const word of ABILITY_PRAISE_WORDS) {
        expect(lower).not.toContain(word);
      }
    }
  });

  it('incorrect pool contains no negative words', () => {
    for (const msg of INCORRECT_FEEDBACK) {
      const lower = msg.toLowerCase();
      for (const word of NEGATIVE_WORDS) {
        expect(lower).not.toContain(word);
      }
    }
  });
});

describe('getRandomFeedback', () => {
  it('returns a string from the correct pool', () => {
    const msg = getRandomFeedback('correct');
    expect((CORRECT_FEEDBACK as readonly string[]).includes(msg)).toBe(true);
  });

  it('returns a string from the incorrect pool', () => {
    const msg = getRandomFeedback('incorrect');
    expect((INCORRECT_FEEDBACK as readonly string[]).includes(msg)).toBe(true);
  });

  it('returns a string from the session_end pool', () => {
    const msg = getRandomFeedback('session_end');
    expect((SESSION_END.celebrations as readonly string[]).includes(msg)).toBe(true);
  });

  it('never returns same message consecutively over 50 iterations', () => {
    for (const type of ['correct', 'incorrect', 'session_end'] as const) {
      let prev = '';
      for (let i = 0; i < 50; i++) {
        const msg = getRandomFeedback(type);
        if (i > 0) {
          expect(msg).not.toBe(prev);
        }
        prev = msg;
      }
    }
  });
});
