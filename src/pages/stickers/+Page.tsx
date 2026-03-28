import { useState, useEffect } from 'react';
import { Button, Center, Group, Loader, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { IconArrowLeft, IconFlame } from '@tabler/icons-react';
import { getAllStickers } from '@/db';
import { getStickerEmoji } from '@/data/messages';
import type { StickerRow } from '@/db/schema';
import stickerStyles from './Stickers.module.css';

export { Page };

function stickerVisual(index: number, type: string): React.JSX.Element {
  if (type.startsWith('streak_')) return <IconFlame size={32} color="#EF5350" />;
  return <span style={{ fontSize: 32, lineHeight: 1 }}>{getStickerEmoji(index)}</span>;
}

function stickerLabel(type: string): string {
  if (type === 'session') return 'Sesja';
  if (type.startsWith('streak_')) {
    const days = type.replace('streak_', '');
    return `Seria ${days} dni`;
  }
  return type;
}

function Page(): React.JSX.Element {
  const [loading, setLoading] = useState(true);
  const [stickers, setStickers] = useState<StickerRow[]>([]);

  useEffect(() => {
    async function load(): Promise<void> {
      const all = await getAllStickers();
      setStickers(all);
      setLoading(false);
    }
    void load();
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
      <Paper shadow="sm" p="xl" radius="md" maw={600} w="100%" my="md">
        <Stack gap="lg">
          <Group justify="space-between" align="center">
            <Button
              variant="subtle"
              leftSection={<IconArrowLeft size={18} />}
              onClick={() => { window.location.href = '/'; }}
              aria-label="Wróć"
            >
              Wróć
            </Button>
            <Title order={2} c="#1A1A2E">
              Naklejki
            </Title>
            <div style={{ width: 80 }} />
          </Group>

          {stickers.length === 0 ? (
            <Text c="dimmed" ta="center" size="lg">
              Jeszcze nie masz naklejek. Ukończ sesję, żeby zdobyć pierwszą!
            </Text>
          ) : (
            <>
              <Text c="dimmed" size="sm" ta="center">
                Zebrano: {stickers.length}
              </Text>
              <SimpleGrid cols={{ base: 3, sm: 4, md: 5 }} spacing="md">
                {stickers.map((s, index) => (
                  <Paper
                    key={s.id}
                    withBorder
                    radius="md"
                    p="sm"
                    className={stickerStyles.stickerItem}
                    style={{ textAlign: 'center', animationDelay: `${Math.min(index * 0.05, 1)}s` }}
                  >
                    {stickerVisual(index, s.sticker_type)}
                    <Text size="xs" c="dimmed" mt={4}>
                      {stickerLabel(s.sticker_type)}
                    </Text>
                  </Paper>
                ))}
              </SimpleGrid>
            </>
          )}
        </Stack>
      </Paper>
    </Center>
  );
}
