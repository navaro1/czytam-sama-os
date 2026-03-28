import { useRef, useCallback, useEffect } from 'react';
import { ActionIcon, Group } from '@mantine/core';
import { IconPlant2, IconSticker, IconSettings } from '@tabler/icons-react';

interface NavigationBarProps {
  readonly onSettingsUnlock: () => void;
}

const SETTINGS_HOLD_MS = 3000;

function useLongPress(onLongPress: () => void, threshold: number) {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
    };
  }, []);

  const start = useCallback(() => {
    firedRef.current = false;
    timeoutRef.current = setTimeout(() => {
      firedRef.current = true;
      onLongPress();
    }, threshold);
  }, [onLongPress, threshold]);

  const cancel = useCallback(() => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  return {
    onMouseDown: start,
    onMouseUp: cancel,
    onMouseLeave: cancel,
    onTouchStart: start,
    onTouchEnd: cancel,
  };
}

export function NavigationBar({ onSettingsUnlock }: NavigationBarProps): React.JSX.Element {
  const longPressHandlers = useLongPress(onSettingsUnlock, SETTINGS_HOLD_MS);

  return (
    <Group gap="xl" justify="center">
      <ActionIcon
        component="a"
        href="/garden"
        variant="subtle"
        size="xl"
        aria-label="Ogród"
      >
        <IconPlant2 size={28} />
      </ActionIcon>

      <ActionIcon
        component="a"
        href="/stickers"
        variant="subtle"
        size="xl"
        aria-label="Naklejki"
      >
        <IconSticker size={28} />
      </ActionIcon>

      <ActionIcon
        variant="subtle"
        size="xl"
        aria-label="Ustawienia"
        {...longPressHandlers}
      >
        <IconSettings size={28} />
      </ActionIcon>
    </Group>
  );
}
