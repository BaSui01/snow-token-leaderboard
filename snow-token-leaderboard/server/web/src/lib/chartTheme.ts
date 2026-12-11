import type { ResolvedTheme } from '../hooks/useTheme';

export interface ChartPalette {
  axisText: string;
  axisLine: string;
  splitLine: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
  cardBg: string;
  series: [string, string, string];
  pie: string[];
}

const LIGHT: ChartPalette = {
  axisText: '#6b7280',
  axisLine: '#dfe3e8',
  splitLine: '#eceff2',
  tooltipBg: '#ffffff',
  tooltipBorder: '#e3e6ea',
  tooltipText: '#16181d',
  cardBg: '#ffffff',
  series: ['#10b981', '#3b82f6', '#f59e0b'],
  pie: ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#ec4899', '#84cc16', '#94a3b8']
};

const DARK: ChartPalette = {
  axisText: '#9aa3b2',
  axisLine: '#333945',
  splitLine: '#2b3038',
  tooltipBg: '#1e2128',
  tooltipBorder: '#333945',
  tooltipText: '#e7e9ee',
  cardBg: '#1e2128',
  series: ['#34d399', '#60a5fa', '#fbbf24'],
  pie: ['#34d399', '#60a5fa', '#fbbf24', '#a78bfa', '#f87171', '#22d3ee', '#f472b6', '#a3e635', '#94a3b8']
};

export function getChartPalette(theme: ResolvedTheme): ChartPalette {
  return theme === 'dark' ? DARK : LIGHT;
}
