import type { LucideIcon } from 'lucide-react';
import { Activity, ArrowDownToLine, ArrowUpFromLine, Coins, Database } from 'lucide-react';
import type { GlobalStats } from '../types';
import { formatExact, formatPercent, formatTokens, toNumber } from '../lib/format';
import { Skeleton } from './ui';

interface KpiCardsProps {
  stats: GlobalStats | null;
  loading: boolean;
}

interface KpiDefinition {
  key: string;
  label: string;
  value: string;
  exact: string;
  sub: string;
  icon: LucideIcon;
}

function buildDefinitions(stats: GlobalStats | null): KpiDefinition[] {
  const totalTokens = toNumber(stats?.totalTokens);
  const avgDailyTokens = toNumber(stats?.avgDailyTokens);
  const inputTokens = toNumber(stats?.inputTokens);
  const cacheWriteTokens = toNumber(stats?.cacheWriteTokens);
  const cacheReadTokens = toNumber(stats?.cacheReadTokens);
  const outputTokens = toNumber(stats?.outputTokens);
  const avgDailyOutputTokens = toNumber(stats?.avgDailyOutputTokens);
  const cacheHitRate = toNumber(stats?.cacheHitRate);
  const requests = toNumber(stats?.requests);
  const users = toNumber(stats?.users);
  const successRate = toNumber(stats?.successRate);

  return [
    {
      key: 'total',
      label: '全站总 Tokens',
      value: formatTokens(totalTokens),
      exact: `${formatExact(totalTokens)} Tokens`,
      sub: `日均 ${formatTokens(avgDailyTokens)}`,
      icon: Coins
    },
    {
      key: 'input',
      label: '输入 Tokens（含缓存写入）',
      value: formatTokens(inputTokens),
      exact: `${formatExact(inputTokens)} Tokens`,
      sub: `缓存写入 ${formatTokens(cacheWriteTokens)}`,
      icon: ArrowDownToLine
    },
    {
      key: 'output',
      label: '输出 Tokens',
      value: formatTokens(outputTokens),
      exact: `${formatExact(outputTokens)} Tokens`,
      sub: `日均 ${formatTokens(avgDailyOutputTokens)}`,
      icon: ArrowUpFromLine
    },
    {
      key: 'cache',
      label: '全站缓存命中率',
      value: `${(cacheHitRate * 100).toFixed(2)}%`,
      exact: `输入总量 ${formatExact(inputTokens)} · 缓存读取 ${formatExact(cacheReadTokens)}`,
      sub: `缓存读取 ${formatTokens(cacheReadTokens)}`,
      icon: Database
    },
    {
      key: 'requests',
      label: '全站总请求数',
      value: formatTokens(requests),
      exact: `${formatExact(requests)} 次请求`,
      sub: `${formatExact(users)} 人参与 · 成功率 ${formatPercent(successRate)}`,
      icon: Activity
    }
  ];
}

export function KpiCards({ stats, loading }: KpiCardsProps) {
  const definitions = buildDefinitions(stats);
  const showSkeleton = loading && stats === null;
  const empty = !loading && stats === null;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {definitions.map((definition) => {
        const Icon = definition.icon;
        return (
          <article key={definition.key} className="card min-w-0 p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-medium leading-5 text-muted">{definition.label}</p>
              <Icon size={16} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
            </div>
            {showSkeleton ? (
              <Skeleton className="mt-3 h-7 w-24" />
            ) : (
              <p
                title={empty ? '暂无数据' : definition.exact}
                className="mt-2 truncate text-2xl font-semibold tracking-tight text-ink tabular-nums"
              >
                {empty ? '—' : definition.value}
              </p>
            )}
            {showSkeleton ? (
              <Skeleton className="mt-2 h-3 w-28" />
            ) : (
              <p
                className="mt-1 truncate text-xs text-muted tabular-nums"
                title={empty ? '暂无数据' : definition.sub}
              >
                {empty ? '暂无数据' : definition.sub}
              </p>
            )}
          </article>
        );
      })}
    </div>
  );
}
