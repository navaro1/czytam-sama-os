import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Badge,
  Button,
  Center,
  Group,
  Loader,
  NumberInput,
  Paper,
  SegmentedControl,
  Stack,
  Switch,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { IconArrowLeft, IconChartBar } from '@tabler/icons-react';
import {
  getAllSettings, setSetting, unlockZeszyt, getStickerCount, clearAllStickers,
  getAllZeszytProgress, deleteProfileDb, exportDb, importDb, downloadBlob,
} from '@/db';
import { SETTINGS, PROGRESSION, SETTINGS_PHASE2 } from '@/data/messages';
import { OptimizerSection } from '@/components/Optimizer';
import { checkProgressionSuggestion } from '@/engine/progression';
import type { ProgressionSuggestion } from '@/engine/progression';
import { getActiveProfileId, getAllProfiles, clearActiveProfileId, deleteProfile } from '@/engine/profiles';
import type { CurriculumProgressRow } from '@/db/schema';

export { Page };

const DATA_SECTION = {
  sectionTitle: 'Dane',
  exportButton: 'Eksportuj dane',
  importButton: 'Importuj dane',
  importConfirm: 'To zastąpi wszystkie dane nauki. Na pewno?',
  importSuccess: 'Dane zaimportowane pomyślnie',
} as const;

function Page(): React.JSX.Element {
  const [loading, setLoading] = useState(true);
  const [childName, setChildName] = useState('');
  const [newCards, setNewCards] = useState(2);
  const [maxCards, setMaxCards] = useState(12);
  const [sessionTime, setSessionTime] = useState(10);
  const [soundEffects, setSoundEffects] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteProfile, setConfirmDeleteProfile] = useState(false);
  const [profileName, setProfileName] = useState<string | null>(null);
  const [progressionSuggestion, setProgressionSuggestion] = useState<ProgressionSuggestion | null>(null);
  const [gardenTheme, setGardenTheme] = useState('unicorn');
  const [stickerCount, setStickerCountState] = useState(0);
  const [confirmStickerReset, setConfirmStickerReset] = useState(false);
  const [zeszytProgress, setZeszytProgress] = useState<CurriculumProgressRow[]>([]);
  const [confirmImport, setConfirmImport] = useState(false);
  const [dataMessage, setDataMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nameDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    async function load(): Promise<void> {
      const settings = await getAllSettings();
      setChildName(settings['child_name'] ?? '');
      setNewCards(parseInt(settings['new_cards_per_session'] ?? '2', 10));
      setMaxCards(parseInt(settings['max_cards_per_session'] ?? '12', 10));
      setSessionTime(parseInt(settings['session_time_minutes'] ?? '10', 10));
      setSoundEffects(settings['sound_effects_enabled'] !== 'false');

      const activeId = getActiveProfileId();
      if (activeId) {
        const profiles = await getAllProfiles();
        const active = profiles.find((p) => p.id === activeId);
        setProfileName(active?.name ?? null);
      }

      setGardenTheme(settings['garden_theme'] ?? 'unicorn');

      const count = await getStickerCount();
      setStickerCountState(count);

      const progress = await getAllZeszytProgress();
      setZeszytProgress(progress);

      const childName = settings['child_name'] ?? '';
      const suggestion = await checkProgressionSuggestion(childName);
      setProgressionSuggestion(suggestion);

      setLoading(false);
    }
    void load();

    return () => {
      if (nameDebounceRef.current !== null) clearTimeout(nameDebounceRef.current);
    };
  }, []);

  const saveSetting = useCallback(async (key: string, value: string): Promise<void> => {
    await setSetting(key, value);
  }, []);

  const handleNameChange = useCallback(
    (value: string) => {
      setChildName(value);
      if (nameDebounceRef.current !== null) clearTimeout(nameDebounceRef.current);
      nameDebounceRef.current = setTimeout(() => {
        void saveSetting('child_name', value);
      }, 300);
    },
    [saveSetting],
  );

  const handleNewCardsChange = useCallback(
    (value: string | number) => {
      const num = clamp(typeof value === 'string' ? parseInt(value, 10) || 1 : value, 1, 5);
      setNewCards(num);
      void saveSetting('new_cards_per_session', String(num));
    },
    [saveSetting],
  );

  const handleMaxCardsChange = useCallback(
    (value: string | number) => {
      const num = clamp(typeof value === 'string' ? parseInt(value, 10) || 5 : value, 5, 20);
      const clamped = Math.max(num, newCards);
      setMaxCards(clamped);
      void saveSetting('max_cards_per_session', String(clamped));
    },
    [saveSetting, newCards],
  );

  const handleSessionTimeChange = useCallback(
    (value: string | number) => {
      const num = clamp(typeof value === 'string' ? parseInt(value, 10) || 5 : value, 5, 15);
      setSessionTime(num);
      void saveSetting('session_time_minutes', String(num));
    },
    [saveSetting],
  );

  const handleSoundToggle = useCallback(
    (checked: boolean) => {
      setSoundEffects(checked);
      void saveSetting('sound_effects_enabled', String(checked));
    },
    [saveSetting],
  );

  const handleGardenThemeChange = useCallback(
    (value: string) => {
      setGardenTheme(value);
      void saveSetting('garden_theme', value);
    },
    [saveSetting],
  );

  const handleStickerReset = useCallback(async () => {
    await clearAllStickers();
    setStickerCountState(0);
    setConfirmStickerReset(false);
  }, []);

  const handleUnlockZeszyt = useCallback(async (zeszytNumber: number) => {
    await unlockZeszyt(zeszytNumber, new Date());
    const progress = await getAllZeszytProgress();
    setZeszytProgress(progress);
    const suggestion = await checkProgressionSuggestion(childName);
    setProgressionSuggestion(suggestion);
  }, [childName]);

  const handleResetOnboarding = useCallback(async () => {
    await setSetting('onboarding_completed', 'false');
    window.location.href = '/';
  }, []);

  const handleExport = useCallback(async () => {
    const blob = await exportDb();
    const now = new Date().toISOString().slice(0, 10);
    downloadBlob(blob, `sama-czytam-${now}.sqlite`);
  }, []);

  const handleImportFile = useCallback(async (file: File) => {
    try {
      await importDb(file);
      setDataMessage(DATA_SECTION.importSuccess);
      setConfirmImport(false);
      setTimeout(() => { window.location.reload(); }, 1500);
    } catch {
      // Invalid file or import error
    }
  }, []);

  const handleDeleteProfile = useCallback(async () => {
    const activeId = getActiveProfileId();
    if (!activeId) return;
    await deleteProfileDb(activeId);
    await deleteProfile(activeId);
    clearActiveProfileId();
    window.location.href = '/';
  }, []);

  if (loading) {
    return (
      <Center h="100vh">
        <Loader size="lg" />
      </Center>
    );
  }

  return (
    <Center mih="100vh" p="md" style={{ alignItems: 'flex-start' }}>
      <Paper shadow="sm" p="xl" radius="md" maw={480} w="100%" my="md">
        <Stack gap="lg">
          <Group justify="space-between" align="center">
            <Button
              variant="subtle"
              leftSection={<IconArrowLeft size={18} />}
              onClick={() => { window.location.href = '/'; }}
              aria-label={SETTINGS.backButton}
            >
              {SETTINGS.backButton}
            </Button>
            <Title order={2} c="#1A1A2E">
              {SETTINGS.title}
            </Title>
            <div style={{ width: 80 }} />
          </Group>

          {profileName !== null && (
            <Paper withBorder p="sm" radius="sm">
              <Stack gap="xs">
                <Text size="sm" fw={600} c="dimmed">
                  {SETTINGS.profileSection}
                </Text>
                <Text size="lg" fw={700}>
                  {profileName}
                </Text>
                <Group gap="xs">
                  <Button
                    variant="light"
                    size="xs"
                    onClick={() => { clearActiveProfileId(); window.location.href = '/?pick=1'; }}
                  >
                    {SETTINGS.switchProfileButton}
                  </Button>
                </Group>
                {confirmDeleteProfile ? (
                  <Group gap="sm">
                    <Text size="sm">{SETTINGS.deleteProfileConfirm}</Text>
                    <Button
                      color="red"
                      size="xs"
                      onClick={() => void handleDeleteProfile()}
                    >
                      Tak
                    </Button>
                    <Button
                      variant="subtle"
                      size="xs"
                      onClick={() => setConfirmDeleteProfile(false)}
                    >
                      Nie
                    </Button>
                  </Group>
                ) : (
                  <Button
                    variant="light"
                    color="red"
                    size="xs"
                    onClick={() => setConfirmDeleteProfile(true)}
                  >
                    {SETTINGS.deleteProfileButton}
                  </Button>
                )}
              </Stack>
            </Paper>
          )}

          {progressionSuggestion && (
            <Paper withBorder p="sm" radius="sm">
              <Stack gap="xs">
                <Text size="sm" fw={600} c="dimmed">
                  {SETTINGS.progressionSection}
                </Text>
                <Text size="md">
                  {progressionSuggestion.message}
                </Text>
                <Button
                  color="green"
                  size="sm"
                  onClick={() => void handleUnlockZeszyt(progressionSuggestion.nextZeszytNumber)}
                >
                  {PROGRESSION.unlockButton(progressionSuggestion.nextZeszytNumber)}
                </Button>
              </Stack>
            </Paper>
          )}

          <TextInput
            label={SETTINGS.childNameLabel}
            placeholder={SETTINGS.childNamePlaceholder}
            value={childName}
            onChange={(e) => handleNameChange(e.currentTarget.value)}
          />

          <NumberInput
            label={SETTINGS.newCardsLabel}
            value={newCards}
            onChange={handleNewCardsChange}
            min={1}
            max={5}
            clampBehavior="strict"
          />

          <NumberInput
            label={SETTINGS.maxCardsLabel}
            value={maxCards}
            onChange={handleMaxCardsChange}
            min={5}
            max={20}
            clampBehavior="strict"
          />

          <NumberInput
            label={SETTINGS.sessionTimeLabel}
            value={sessionTime}
            onChange={handleSessionTimeChange}
            min={5}
            max={15}
            clampBehavior="strict"
          />

          <Switch
            label={SETTINGS.soundEffectsLabel}
            checked={soundEffects}
            onChange={(e) => handleSoundToggle(e.currentTarget.checked)}
          />

          {/* Dashboard link */}
          <Button
            variant="light"
            leftSection={<IconChartBar size={18} />}
            onClick={() => { window.location.href = '/dashboard'; }}
          >
            {SETTINGS_PHASE2.dashboardLink}
          </Button>

          {/* FSRS Optimizer */}
          <OptimizerSection />

          {/* Data export/import */}
          <Paper withBorder p="sm" radius="sm">
            <Stack gap="xs">
              <Text size="sm" fw={600} c="dimmed">
                {DATA_SECTION.sectionTitle}
              </Text>

              <Group gap="xs">
                <Button
                  variant="light"
                  size="xs"
                  onClick={() => void handleExport()}
                >
                  {DATA_SECTION.exportButton}
                </Button>

                {confirmImport ? (
                  <Group gap="sm">
                    <Text size="sm">{DATA_SECTION.importConfirm}</Text>
                    <Button
                      color="red"
                      size="xs"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Tak
                    </Button>
                    <Button
                      variant="subtle"
                      size="xs"
                      onClick={() => setConfirmImport(false)}
                    >
                      Nie
                    </Button>
                  </Group>
                ) : (
                  <Button
                    variant="light"
                    size="xs"
                    onClick={() => setConfirmImport(true)}
                  >
                    {DATA_SECTION.importButton}
                  </Button>
                )}
              </Group>

              <input
                ref={fileInputRef}
                type="file"
                accept=".sqlite"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleImportFile(file);
                }}
              />

              {dataMessage && (
                <Text size="sm" c="green" fw={500}>
                  {dataMessage}
                </Text>
              )}
            </Stack>
          </Paper>

          {/* Garden theme selector */}
          <Stack gap="xs">
            <Text size="sm" fw={600}>{SETTINGS_PHASE2.gardenThemeLabel}</Text>
            <SegmentedControl
              value={gardenTheme}
              onChange={handleGardenThemeChange}
              data={[
                { label: SETTINGS_PHASE2.gardenThemeUnicorn, value: 'unicorn' },
                { label: SETTINGS_PHASE2.gardenThemeBallerina, value: 'ballerina' },
              ]}
            />
          </Stack>

          {/* Sticker management */}
          <Paper withBorder p="sm" radius="sm">
            <Stack gap="xs">
              <Text size="sm" fw={600} c="dimmed">
                {SETTINGS_PHASE2.stickerSection}
              </Text>
              <Text size="md">
                {SETTINGS_PHASE2.stickerCount(stickerCount)}
              </Text>
              {confirmStickerReset ? (
                <Group gap="sm">
                  <Text size="sm">{SETTINGS_PHASE2.stickerResetConfirm}</Text>
                  <Button
                    color="red"
                    size="xs"
                    onClick={() => void handleStickerReset()}
                  >
                    Tak
                  </Button>
                  <Button
                    variant="subtle"
                    size="xs"
                    onClick={() => setConfirmStickerReset(false)}
                  >
                    Nie
                  </Button>
                </Group>
              ) : (
                <Button
                  variant="light"
                  size="xs"
                  onClick={() => setConfirmStickerReset(true)}
                >
                  {SETTINGS_PHASE2.stickerResetButton}
                </Button>
              )}
            </Stack>
          </Paper>

          {/* Zeszyt management */}
          <Paper withBorder p="sm" radius="sm">
            <Stack gap="xs">
              <Text size="sm" fw={600} c="dimmed">
                {SETTINGS_PHASE2.zeszytManagementTitle}
              </Text>
              {Array.from({ length: 18 }, (_, i) => i + 1).map((num) => {
                const row = zeszytProgress.find((z) => z.zeszyt_number === num);
                const isUnlocked = row?.unlocked === 1;
                const highestUnlocked = zeszytProgress
                  .filter((z) => z.unlocked === 1)
                  .reduce((max, z) => Math.max(max, z.zeszyt_number), 0);
                const canUnlock = !isUnlocked && num === highestUnlocked + 1;

                return (
                  <Group key={num} justify="space-between" align="center">
                    <Text size="sm">Zeszyt {num}</Text>
                    {isUnlocked ? (
                      <Badge color="green" variant="light" size="sm">
                        {SETTINGS_PHASE2.zeszytUnlocked}
                      </Badge>
                    ) : canUnlock ? (
                      <Button
                        size="xs"
                        variant="light"
                        color="green"
                        onClick={() => void handleUnlockZeszyt(num)}
                      >
                        {SETTINGS_PHASE2.zeszytUnlockButton(num)}
                      </Button>
                    ) : (
                      <Badge color="gray" variant="light" size="sm">
                        {SETTINGS_PHASE2.zeszytLocked}
                      </Badge>
                    )}
                  </Group>
                );
              })}
            </Stack>
          </Paper>

          {confirmReset ? (
            <Group gap="sm">
              <Text size="sm">{SETTINGS.resetOnboardingConfirm}</Text>
              <Button
                color="red"
                size="xs"
                onClick={() => void handleResetOnboarding()}
              >
                Tak
              </Button>
              <Button
                variant="subtle"
                size="xs"
                onClick={() => setConfirmReset(false)}
              >
                Nie
              </Button>
            </Group>
          ) : (
            <Button
              variant="light"
              onClick={() => setConfirmReset(true)}
            >
              {SETTINGS.resetOnboardingButton}
            </Button>
          )}
        </Stack>
      </Paper>
    </Center>
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
