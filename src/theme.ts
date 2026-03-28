import { createTheme, MantineColorsTuple } from '@mantine/core';

const positive: MantineColorsTuple = [
  '#e8f5e9',
  '#c8e6c9',
  '#a5d6a7',
  '#81c784',
  '#66bb6a',
  '#4CAF50',
  '#43a047',
  '#388e3c',
  '#2e7d32',
  '#1b5e20',
];

const neutral: MantineColorsTuple = [
  '#e8eaf6',
  '#c5cae9',
  '#9fa8da',
  '#7986cb',
  '#6573c3',
  '#5C6BC0',
  '#5161b0',
  '#45559a',
  '#3a4a85',
  '#2a3666',
];

const negative: MantineColorsTuple = [
  '#ffebee',
  '#ffcdd2',
  '#ef9a9a',
  '#e57373',
  '#ef5350',
  '#EF5350',
  '#e53935',
  '#d32f2f',
  '#c62828',
  '#b71c1c',
];

const celebration: MantineColorsTuple = [
  '#fff8e1',
  '#ffecb3',
  '#ffe082',
  '#ffd54f',
  '#ffca28',
  '#FFD54F',
  '#ffb300',
  '#ffa000',
  '#ff8f00',
  '#ff6f00',
];

export const theme = createTheme({
  colors: {
    positive,
    neutral,
    negative,
    celebration,
  },
  primaryColor: 'neutral',
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  other: {
    bgMain: '#FEFDF8',
    textPrimary: '#1A1A2E',
    bgCard: '#FFFFFF',
    textHint: '#9E9E9E',
  },
});
