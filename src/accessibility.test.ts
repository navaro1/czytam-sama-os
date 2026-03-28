import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import { CORRECT_FEEDBACK, INCORRECT_FEEDBACK, SESSION_END } from './data/messages';

function getAllFiles(dir: string, ext: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry === 'node_modules' || entry === '.git' || entry === 'dist') continue;
      results.push(...getAllFiles(full, ext));
    } else if (full.endsWith(ext)) {
      results.push(full);
    }
  }
  return results;
}

const ABILITY_PRAISE_WORDS = ['mądra', 'mądry', 'zdolne', 'zdolny', 'zdolna', 'inteligentna', 'inteligentny', 'geniusz'];

describe('Accessibility verification (F-024)', () => {
  it('source files contain no external URLs (excluding test files)', () => {
    const srcDir = join(__dirname);
    const tsFiles = getAllFiles(srcDir, '.ts')
      .concat(getAllFiles(srcDir, '.tsx'))
      .filter((f) => !f.includes('.test.') && !f.includes('test-setup'));

    const urlPattern = /https?:\/\/[^\s'"`)]+/g;

    for (const file of tsFiles) {
      const content = readFileSync(file, 'utf-8');
      const matches = content.match(urlPattern) ?? [];
      const external = matches.filter((url) =>
        !url.startsWith('http://localhost') && !url.startsWith('https://localhost'),
      );
      expect(external, `External URL found in ${file}: ${external.join(', ')}`).toHaveLength(0);
    }
  });

  it('CSS files with @keyframes include prefers-reduced-motion', () => {
    const srcDir = join(__dirname);
    const cssFiles = getAllFiles(srcDir, '.css');

    for (const file of cssFiles) {
      const content = readFileSync(file, 'utf-8');
      if (content.includes('@keyframes')) {
        expect(
          content.includes('prefers-reduced-motion'),
          `${file} has @keyframes but no prefers-reduced-motion media query`,
        ).toBe(true);
      }
    }
  });

  it('feedback messages contain no ability-praise (belt-and-suspenders)', () => {
    const allMessages = [
      ...CORRECT_FEEDBACK,
      ...INCORRECT_FEEDBACK,
      ...SESSION_END.celebrations,
    ];

    for (const msg of allMessages) {
      const lower = msg.toLowerCase();
      for (const word of ABILITY_PRAISE_WORDS) {
        expect(lower, `"${msg}" contains ability-praise word "${word}"`).not.toContain(word);
      }
    }
  });
});
