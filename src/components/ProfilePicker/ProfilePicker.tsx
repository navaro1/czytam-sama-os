import { useState, useCallback, useRef, useEffect } from 'react';
import { Center, Stack, Text, Title } from '@mantine/core';
import type { UserProfile } from '@/types';
import { PROFILES } from '@/data/messages';
import { CreateProfileDialog } from './CreateProfileDialog';
import styles from './ProfilePicker.module.css';

const ADD_HOLD_MS = 3000;

interface ProfilePickerProps {
  readonly profiles: readonly UserProfile[];
  readonly onSelect: (profileId: string) => void;
  readonly onCreateProfile: (name: string) => void;
}

export function ProfilePicker({
  profiles,
  onSelect,
  onCreateProfile,
}: ProfilePickerProps): React.JSX.Element {
  const [showCreate, setShowCreate] = useState(false);
  const holdTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdFiredRef = useRef(false);

  useEffect(() => {
    return () => {
      if (holdTimeoutRef.current !== null) clearTimeout(holdTimeoutRef.current);
    };
  }, []);

  const handleAddStart = useCallback(() => {
    holdFiredRef.current = false;
    holdTimeoutRef.current = setTimeout(() => {
      holdFiredRef.current = true;
      setShowCreate(true);
    }, ADD_HOLD_MS);
  }, []);

  const handleAddCancel = useCallback(() => {
    if (holdTimeoutRef.current !== null) {
      clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
  }, []);

  const handleCreate = useCallback(
    (name: string) => {
      setShowCreate(false);
      onCreateProfile(name);
    },
    [onCreateProfile],
  );

  if (showCreate) {
    return (
      <Center h="100vh">
        <CreateProfileDialog
          onConfirm={handleCreate}
          onCancel={() => setShowCreate(false)}
        />
      </Center>
    );
  }

  // If no profiles exist, show create dialog directly (no parent lock needed for first profile)
  if (profiles.length === 0) {
    return (
      <Center h="100vh">
        <CreateProfileDialog
          onConfirm={handleCreate}
          onCancel={() => {/* no-op — must create at least one */}}
        />
      </Center>
    );
  }

  return (
    <Center h="100vh">
      <Stack align="center" gap="xl">
        <Title order={1} c="#1A1A2E">
          {PROFILES.pickerTitle}
        </Title>

        <div className={styles['grid']}>
          {profiles.map((profile) => (
            <button
              key={profile.id}
              type="button"
              className={styles['profileCard']}
              onClick={() => onSelect(profile.id)}
              aria-label={profile.name}
            >
              <Text size="lg" fw={700} c="#1A1A2E" lineClamp={2}>
                {profile.name}
              </Text>
            </button>
          ))}

          <button
            type="button"
            className={`${styles['profileCard']} ${styles['addCard']}`}
            aria-label={PROFILES.addProfile}
            onMouseDown={handleAddStart}
            onMouseUp={handleAddCancel}
            onMouseLeave={handleAddCancel}
            onTouchStart={handleAddStart}
            onTouchEnd={handleAddCancel}
          >
            +
          </button>
        </div>
      </Stack>
    </Center>
  );
}
