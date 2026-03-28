// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { theme } from '@/theme';
import { ONBOARDING } from '@/data/messages';
import { OnboardingFlow } from './OnboardingFlow';

function renderOnboarding(onComplete = vi.fn()) {
  const result = render(
    <MantineProvider theme={theme}>
      <OnboardingFlow onComplete={onComplete} />
    </MantineProvider>,
  );
  return { ...result, onComplete };
}

describe('OnboardingFlow', () => {
  it('step 0 shows welcome text', () => {
    renderOnboarding();
    expect(screen.getByText(ONBOARDING.welcomeTitle)).toBeInTheDocument();
    expect(screen.getByText(ONBOARDING.welcomeSubtitle)).toBeInTheDocument();
  });

  it('"Dalej" navigates from step 0 to step 1 (name input)', () => {
    renderOnboarding();
    fireEvent.click(screen.getByText(ONBOARDING.nextButton));
    expect(screen.getByText(ONBOARDING.namePrompt)).toBeInTheDocument();
  });

  it('name input accepts and preserves text', () => {
    renderOnboarding();
    fireEvent.click(screen.getByText(ONBOARDING.nextButton));

    const input = screen.getByLabelText(ONBOARDING.namePrompt);
    fireEvent.change(input, { target: { value: 'Apolonia' } });
    expect(input).toHaveValue('Apolonia');
  });

  it('"Dalej" navigates from step 1 to step 2 (tutorial)', () => {
    renderOnboarding();
    // step 0 -> 1
    fireEvent.click(screen.getByText(ONBOARDING.nextButton));
    // step 1 -> 2
    fireEvent.click(screen.getByText(ONBOARDING.nextButton));
    expect(screen.getByText(ONBOARDING.tutorialTitle)).toBeInTheDocument();
  });

  it('"Dalej" navigates from step 2 to step 3 (ready)', () => {
    renderOnboarding();
    fireEvent.click(screen.getByText(ONBOARDING.nextButton)); // 0->1
    fireEvent.click(screen.getByText(ONBOARDING.nextButton)); // 1->2
    fireEvent.click(screen.getByText(ONBOARDING.nextButton)); // 2->3
    expect(screen.getByText(ONBOARDING.readyTitle)).toBeInTheDocument();
  });

  it('completing flow calls onComplete with entered name', () => {
    const { onComplete } = renderOnboarding();
    fireEvent.click(screen.getByText(ONBOARDING.nextButton)); // 0->1

    const input = screen.getByLabelText(ONBOARDING.namePrompt);
    fireEvent.change(input, { target: { value: 'Apolonia' } });

    fireEvent.click(screen.getByText(ONBOARDING.nextButton)); // 1->2
    fireEvent.click(screen.getByText(ONBOARDING.nextButton)); // 2->3
    fireEvent.click(screen.getByText(ONBOARDING.startButton)); // finish

    expect(onComplete).toHaveBeenCalledWith('Apolonia');
  });

  it('"Pomiń" on tutorial calls onComplete', () => {
    const { onComplete } = renderOnboarding();
    fireEvent.click(screen.getByText(ONBOARDING.nextButton)); // 0->1
    fireEvent.click(screen.getByText(ONBOARDING.nextButton)); // 1->2
    fireEvent.click(screen.getByText(ONBOARDING.skipButton)); // skip

    expect(onComplete).toHaveBeenCalledWith('');
  });

  it('empty name is allowed — onComplete receives empty string', () => {
    const { onComplete } = renderOnboarding();
    fireEvent.click(screen.getByText(ONBOARDING.nextButton)); // 0->1
    // don't type anything
    fireEvent.click(screen.getByText(ONBOARDING.nextButton)); // 1->2
    fireEvent.click(screen.getByText(ONBOARDING.nextButton)); // 2->3
    fireEvent.click(screen.getByText(ONBOARDING.startButton)); // finish

    expect(onComplete).toHaveBeenCalledWith('');
  });
});
