import { useState } from 'react';
import { Button, Center, List, Stack, Text, TextInput, Title } from '@mantine/core';
import { ONBOARDING } from '@/data/messages';

interface OnboardingFlowProps {
  readonly onComplete: (childName: string) => void;
}

export function OnboardingFlow({ onComplete }: OnboardingFlowProps): React.JSX.Element {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');

  const next = (): void => setStep((s) => s + 1);
  const skip = (): void => onComplete(name);
  const finish = (): void => onComplete(name);

  if (step === 0) {
    return (
      <Center h="100vh">
        <Stack align="center" gap="lg">
          <Title order={1}>{ONBOARDING.welcomeTitle}</Title>
          <Text size="lg" c="dimmed">{ONBOARDING.welcomeSubtitle}</Text>
          <Button size="lg" onClick={next}>{ONBOARDING.nextButton}</Button>
        </Stack>
      </Center>
    );
  }

  if (step === 1) {
    return (
      <Center h="100vh">
        <Stack align="center" gap="lg">
          <Title order={2}>{ONBOARDING.namePrompt}</Title>
          <TextInput
            size="lg"
            placeholder={ONBOARDING.namePlaceholder}
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
            aria-label={ONBOARDING.namePrompt}
          />
          <Button size="lg" onClick={next}>{ONBOARDING.nextButton}</Button>
        </Stack>
      </Center>
    );
  }

  if (step === 2) {
    return (
      <Center h="100vh">
        <Stack align="center" gap="lg">
          <Title order={2}>{ONBOARDING.tutorialTitle}</Title>
          <List spacing="sm" size="md">
            {ONBOARDING.tutorialItems.map((item) => (
              <List.Item key={item}>{item}</List.Item>
            ))}
          </List>
          <Button size="lg" onClick={next}>{ONBOARDING.nextButton}</Button>
          <Button variant="subtle" onClick={skip}>{ONBOARDING.skipButton}</Button>
        </Stack>
      </Center>
    );
  }

  return (
    <Center h="100vh">
      <Stack align="center" gap="lg">
        <Title order={1}>{ONBOARDING.readyTitle}</Title>
        <Button size="xl" onClick={finish}>{ONBOARDING.startButton}</Button>
      </Stack>
    </Center>
  );
}
