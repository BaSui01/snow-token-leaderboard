import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';
import type { DailyPoint } from '../types';
import type { ResolvedTheme } from '../hooks/useTheme';
import { getChartPalette } from '../lib/chartTheme';
import { escapeHtml } from '../lib/escape';
import { formatDateLabel, formatExact, formatTokens, toNumber } from '../lib/format';
import { EmptyState, Skeleton } from './ui';

const SERIES_META = [
  { key: 'uncachedInputTokens', name: '未缓存输入', colorIndex: 0 },
  { key: 'cacheReadTokens', name: '缓存读取', colorIndex: 1 },
  { key: 'outputTokens', name: '输出', colorIndex: 2 }
] as const;

interface TrendChartProps {
  daily: DailyPoint[];
  excludeCache: boolean;
  onToggleExclude: () => void;
  theme: ResolvedTheme;
  loading: boolean;
}

interface TooltipItem {
  dataIndex?: number;
}

export function TrendChart({ daily, excludeCache, onToggleExclude, theme, loading }: TrendChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const palette = getChartPalette(theme);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || daily.length === 0) return;
    const chart = echarts.init(element, undefined, { renderer: 'canvas' });
    const currentPalette = getChartPalette(theme);
    const activeSeries = SERIES_META.filter((meta) => !(excludeCache && meta.key === 'cacheReadTokens'));

    const series = activeSeries.map((meta, index) => ({
      name: meta.name,
      type: 'bar' as const,
      stack: 'total',
      barMaxWidth: 26,
      emphasis: { focus: 'series' as const },
      itemStyle: {
        color: currentPalette.series[meta.colorIndex],
        borderRadius: index === activeSeries.length - 1 ? ([3, 3, 0, 0] as [number, number, number, number]) : 0
      },
      data: daily.map((point) => toNumber(point[meta.key]))
    }));

    const option: EChartsOption = {
      animationDuration: 360,
      grid: { left: 4, right: 12, top: 20, bottom: 4, containLabel: true },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow', shadowStyle: { color: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' } },
        backgroundColor: currentPalette.tooltipBg,
        borderColor: currentPalette.tooltipBorder,
        borderWidth: 1,
        padding: [8, 10],
        textStyle: { color: currentPalette.tooltipText, fontSize: 12 },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? (params as TooltipItem[]) : [];
          const dataIndex = typeof list[0]?.dataIndex === 'number' ? list[0].dataIndex : -1;
          const point = dataIndex >= 0 ? daily[dataIndex] : undefined;
          if (!point) return '';
          const header = `<div style="font-weight:600;margin-bottom:4px">${escapeHtml(point.date)}</div>`;
          const rows = activeSeries
            .map((meta) => {
              const color = currentPalette.series[meta.colorIndex];
              return `<div style="display:flex;align-items:center;gap:6px;line-height:20px"><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${color}"></span><span style="flex:1;padding-right:12px">${meta.name}</span><span style="font-variant-numeric:tabular-nums">${formatExact(point[meta.key])}</span></div>`;
            })
            .join('');
          return header + rows;
        }
      },
      xAxis: {
        type: 'category',
        data: daily.map((point) => formatDateLabel(point.date)),
        axisLine: { lineStyle: { color: currentPalette.axisLine } },
        axisTick: { show: false },
        axisLabel: { color: currentPalette.axisText, fontSize: 11, hideOverlap: true }
      },
      yAxis: {
        type: 'value',
        splitNumber: 4,
        axisLine: { show: false },
        splitLine: { lineStyle: { color: currentPalette.splitLine, type: 'dashed' } },
        axisLabel: {
          color: currentPalette.axisText,
          fontSize: 11,
          formatter: (value: number) => formatTokens(value)
        }
      },
      series
    };

    chart.setOption(option, { notMerge: true });
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(element);
    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [daily, excludeCache, theme]);

  return (
    <section className="card p-4 sm:p-5" aria-labelledby="trend-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="trend-title" className="text-sm font-semibold text-ink">
            全站每日趋势
          </h2>
          <p className="mt-0.5 text-xs text-muted">按日堆叠 Token 用量</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 text-[11px] text-muted">
            {SERIES_META.map((meta) => {
              const dimmed = excludeCache && meta.key === 'cacheReadTokens';
              return (
                <span key={meta.key} className={`inline-flex items-center gap-1.5 ${dimmed ? 'opacity-40' : ''}`}>
                  <span
                    className="inline-block h-2 w-2 rounded-sm"
                    style={{ backgroundColor: palette.series[meta.colorIndex] }}
                    aria-hidden="true"
                  />
                  {meta.name}
                </span>
              );
            })}
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={excludeCache}
            onClick={onToggleExclude}
            title="切换是否在趋势图中排除缓存读取"
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-card px-2.5 py-1.5 text-xs text-muted transition-colors hover:text-ink"
          >
            <span>排除缓存读取</span>
            <span
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                excludeCache ? 'bg-accent' : 'bg-line'
              }`}
              aria-hidden="true"
            >
              <span
                className={`absolute left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                  excludeCache ? 'translate-x-4' : ''
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      <div className="mt-3">
        {daily.length === 0 ? (
          loading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : (
            <EmptyState title="当前区间暂无趋势数据" hint="等待客户端上报后刷新" />
          )
        ) : (
          <div
            ref={containerRef}
            className="h-[300px] w-full"
            role="img"
            aria-label="全站每日 Token 用量堆叠柱状图，包含未缓存输入、缓存读取与输出"
          />
        )}
      </div>
    </section>
  );
}
