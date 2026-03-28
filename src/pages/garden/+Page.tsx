import { useState, useEffect } from 'react';
import { Button, Center, Loader, Paper, Stack, Group, Title } from '@mantine/core';
import { IconArrowLeft } from '@tabler/icons-react';
import { getAllZeszyty, getZeszyt } from '@/data/curriculum';
import { GARDEN } from '@/data/messages';
import { getUnlockedZeszyty, getSetting } from '@/db';
import type { CurriculumProgressRow } from '@/db/schema';
import { checkZeszytReadiness } from '@/engine/progression';
import { buildGardenData } from '@/engine/garden';
import type { GardenData, GardenTheme } from '@/engine/garden';
import { GardenGrid, StageMap } from '@/components/Garden';

export { Page };

function Page(): React.JSX.Element {
  const [loading, setLoading] = useState(true);
  const [gardenData, setGardenData] = useState<GardenData | null>(null);
  const [theme, setTheme] = useState<GardenTheme>('unicorn');

  useEffect(() => {
    async function load(): Promise<void> {
      const unlocked = await getUnlockedZeszyty();

      // Refresh graduated_percent for each unlocked zeszyt
      for (const row of unlocked) {
        await checkZeszytReadiness(row.zeszyt_number);
      }

      // Re-fetch after refresh
      const refreshed = await getUnlockedZeszyty();

      // Build progress map
      const progressMap = new Map<number, CurriculumProgressRow>();
      let highestStage = 1;
      for (const row of refreshed) {
        progressMap.set(row.zeszyt_number, row);
        const z = getZeszyt(row.zeszyt_number);
        if (z && z.stage > highestStage) {
          highestStage = z.stage;
        }
      }

      const zeszyty = getAllZeszyty();
      const data = buildGardenData(zeszyty, progressMap, highestStage);
      setGardenData(data);

      const themeSetting = await getSetting('garden_theme');
      if (themeSetting === 'ballerina') {
        setTheme('ballerina');
      }

      setLoading(false);
    }
    void load();
  }, []);

  if (loading || !gardenData) {
    return (
      <Center h="100vh">
        <Loader size="lg" />
      </Center>
    );
  }

  return (
    <Center mih="100vh" p="md" style={{ alignItems: 'flex-start' }}>
      <Paper shadow="sm" p="xl" radius="md" maw={700} w="100%" my="md">
        <Stack gap="lg">
          <Group justify="space-between" align="center">
            <Button
              variant="subtle"
              leftSection={<IconArrowLeft size={18} />}
              onClick={() => { window.location.href = '/'; }}
              aria-label={GARDEN.backButton}
            >
              {GARDEN.backButton}
            </Button>
            <Title order={2} c="#1A1A2E">
              {GARDEN.title}
            </Title>
            <div style={{ width: 80 }} />
          </Group>

          <StageMap stageMap={gardenData.stageMap} />

          <GardenGrid plots={gardenData.plots} theme={theme} />
        </Stack>
      </Paper>
    </Center>
  );
}
