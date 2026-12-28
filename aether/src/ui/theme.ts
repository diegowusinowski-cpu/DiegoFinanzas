import type { MovementType } from '../domain/types';

export const colors = {
  bg: '#0A0A0E',
  surface: '#131319',
  raised: '#1B1B23',
  border: '#25252F',
  text: '#EEECE6',
  muted: '#8E8C99',
  faint: '#5B5966',
  accent: '#B7A4FF',
  accentDim: '#2A2444',
  income: '#7FD6A4',
  expense: '#FF8E7C',
  saving: '#8FC7FF',
  warn: '#EFC16B',
};

export const typeColor: Record<MovementType, string> = {
  expense: colors.expense,
  income: colors.income,
  saving: colors.saving,
};

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  display: 'SpaceGrotesk_500Medium',
  displayBold: 'SpaceGrotesk_700Bold',
};

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
