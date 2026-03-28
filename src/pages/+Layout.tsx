import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import { MantineProvider } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import { theme } from '../theme';

export { Layout };

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <MantineProvider theme={theme} defaultColorScheme="light">
      <Notifications position="top-center" />
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: '#FEFDF8',
        }}
      >
        {children}
      </div>
    </MantineProvider>
  );
}
