import { useState, useCallback } from 'react';
import { Button, Group, Paper, Stack, TextInput, Title } from '@mantine/core';
import { PROFILES } from '@/data/messages';

interface CreateProfileDialogProps {
  readonly onConfirm: (name: string) => void;
  readonly onCancel: () => void;
}

export function CreateProfileDialog({
  onConfirm,
  onCancel,
}: CreateProfileDialogProps): React.JSX.Element {
  const [name, setName] = useState('');

  const handleConfirm = useCallback(() => {
    const trimmed = name.trim();
    if (trimmed.length > 0) {
      onConfirm(trimmed);
    }
  }, [name, onConfirm]);

  return (
    <Paper shadow="sm" p="xl" radius="md" maw={360} w="100%">
      <Stack gap="md">
        <Title order={3} c="#1A1A2E" ta="center">
          {PROFILES.addProfile}
        </Title>

        <TextInput
          label={PROFILES.nameLabel}
          placeholder={PROFILES.namePlaceholder}
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleConfirm(); }}
          autoFocus
        />

        <Group justify="center" gap="sm">
          <Button onClick={handleConfirm} disabled={name.trim().length === 0}>
            {PROFILES.createButton}
          </Button>
          <Button variant="subtle" onClick={onCancel}>
            {PROFILES.cancelButton}
          </Button>
        </Group>
      </Stack>
    </Paper>
  );
}
