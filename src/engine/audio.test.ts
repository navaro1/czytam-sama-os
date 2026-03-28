import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  setSoundEnabled,
  isSoundEnabled,
  playCorrectSound,
  playIncorrectSound,
  playCelebrationSound,
  playStickerSound,
  resetAudioContext,
} from './audio';

function mockAudioContext(): { oscillators: unknown[]; gains: unknown[] } {
  const oscillators: unknown[] = [];
  const gains: unknown[] = [];

  const mockOsc = () => {
    const osc = {
      type: 'sine',
      frequency: { value: 440 },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
    oscillators.push(osc);
    return osc;
  };

  const mockGain = () => {
    const gain = {
      gain: {
        value: 1,
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    };
    gains.push(gain);
    return gain;
  };

  vi.stubGlobal('AudioContext', class MockAudioContext {
    currentTime = 0;
    destination = {};
    createOscillator = vi.fn(mockOsc);
    createGain = vi.fn(mockGain);
  });

  return { oscillators, gains };
}

describe('Audio utility (F-020)', () => {
  beforeEach(() => {
    setSoundEnabled(true);
    resetAudioContext();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('isSoundEnabled reflects setSoundEnabled', () => {
    expect(isSoundEnabled()).toBe(true);
    setSoundEnabled(false);
    expect(isSoundEnabled()).toBe(false);
    setSoundEnabled(true);
    expect(isSoundEnabled()).toBe(true);
  });

  it('play functions do not throw when sound is disabled', () => {
    setSoundEnabled(false);
    expect(() => playCorrectSound()).not.toThrow();
    expect(() => playIncorrectSound()).not.toThrow();
    expect(() => playCelebrationSound()).not.toThrow();
    expect(() => playStickerSound()).not.toThrow();
  });

  it('play functions do not throw when AudioContext is unavailable', () => {
    expect(() => playCorrectSound()).not.toThrow();
    expect(() => playIncorrectSound()).not.toThrow();
    expect(() => playCelebrationSound()).not.toThrow();
    expect(() => playStickerSound()).not.toThrow();
  });

  it('playCorrectSound creates oscillator nodes when enabled', () => {
    const { oscillators } = mockAudioContext();
    playCorrectSound();
    expect(oscillators.length).toBeGreaterThanOrEqual(2);
  });

  it('playIncorrectSound creates oscillator node when enabled', () => {
    const { oscillators } = mockAudioContext();
    playIncorrectSound();
    expect(oscillators.length).toBeGreaterThanOrEqual(1);
  });

  it('disabled sound skips oscillator creation', () => {
    const { oscillators } = mockAudioContext();
    setSoundEnabled(false);
    playCorrectSound();
    playIncorrectSound();
    expect(oscillators.length).toBe(0);
  });
});
