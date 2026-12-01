import type { HabitColor } from '../types';

export interface HabitColorMeta {
  id: HabitColor;
  label: string;
  hex: string;
  darkHex: string;
  softBg: string;
}

export const HABIT_COLORS: HabitColorMeta[] = [
  { id: 'forest', label: 'Forest', hex: '#1F6F54', darkHex: '#34D399', softBg: 'rgba(31, 111, 84, 0.14)' },
  { id: 'ocean', label: 'Ocean', hex: '#2563EB', darkHex: '#60A5FA', softBg: 'rgba(37, 99, 235, 0.14)' },
  { id: 'terracotta', label: 'Terracotta', hex: '#C25934', darkHex: '#FB923C', softBg: 'rgba(194, 89, 52, 0.14)' },
  { id: 'amber', label: 'Amber', hex: '#B45309', darkHex: '#FBBF24', softBg: 'rgba(180, 83, 9, 0.14)' },
  { id: 'teal', label: 'Teal', hex: '#0F766E', darkHex: '#2DD4BF', softBg: 'rgba(15, 118, 110, 0.14)' },
  { id: 'rose', label: 'Rose', hex: '#BE123C', darkHex: '#FB7185', softBg: 'rgba(190, 18, 60, 0.14)' },
];

export function getHabitColorMeta(color: HabitColor): HabitColorMeta {
  return HABIT_COLORS.find((c) => c.id === color) ?? HABIT_COLORS[0];
}
