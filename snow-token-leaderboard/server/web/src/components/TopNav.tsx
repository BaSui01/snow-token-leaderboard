import { Monitor, Moon, RefreshCw, Sun, Trophy } from 'lucide-react';
import type { Range } from '../types';
import type { ResolvedTheme, ThemeMode } from '../hooks/useTheme';
import { THEME_LABELS } from '../hooks/useTheme';

const RANGE_OPTIONS: Array<{ value: Range; label: string }> = [
  { value: 'today', label: '今日' },
  { value: '7d', label: '近 7 天' },
  { value: '30d', label: '近 30 天' },
  { value: 'all', label: '全部时间' }
];

interface TopNavProps {
  range: Range;
  onRangeChange: (range: Range) => void;
  onRefresh: () => void;
  refreshing: boolean;
  themeMode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  onCycleTheme: () => void;
}

export function TopNav({
  range,
  onRangeChange,
  onRefresh,
  refreshing,
  themeMode,
  resolvedTheme,
  onCycleTheme
}: TopNavProps) {
  const ThemeIcon = themeMode === 'light' ? Sun : themeMode === 'dark' ? Moon : Monitor;
  const themeLabel = `主题：${THEME_LABELS[themeMode]}，点击切换`;

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-page/85 backdrop-blur">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/12 text-accent">
            <Trophy size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold tracking-tight text-ink">Snow Token 排行榜</h1>
            <p className="hidden truncate text-xs text-muted sm:block">全站 Token 用量与模型排行</p>
          </div>
        </div>

        <div className="order-3 w-full overflow-x-auto sm:order-2 sm:ml-4 sm:w-auto">
          <div role="group" aria-label="统计区间" className="seg-group w-full sm:w-auto">
            {RANGE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onRangeChange(option.value)}
                aria-pressed={range === option.value}
                title={`切换到${option.label}`}
                className={`seg-item flex-1 whitespace-nowrap sm:flex-none ${
                  range === option.value ? 'seg-item-active' : ''
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="order-2 ml-auto flex items-center gap-2 sm:order-3">
          <button
            type="button"
            onClick={onCycleTheme}
            aria-label={themeLabel}
            title={themeLabel}
            className="icon-btn"
          >
            <ThemeIcon size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label={refreshing ? '正在刷新数据' : '刷新数据'}
            title={refreshing ? '正在刷新数据' : '刷新数据'}
            className="icon-btn"
          >
            <RefreshCw size={17} className={refreshing ? 'animate-spin' : ''} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="sr-only" aria-live="polite">
        {resolvedTheme === 'dark' ? '当前为深色主题' : '当前为浅色主题'}
      </div>
    </header>
  );
}
