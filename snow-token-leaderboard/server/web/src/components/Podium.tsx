import { Crown } from 'lucide-react';
import type { LeaderboardItem } from '../types';
import { avatarColor, avatarInitial } from '../lib/avatar';
import { formatExact, formatRank, formatTokens } from '../lib/format';
import { Skeleton } from './ui';

interface PodiumProps {
  items: LeaderboardItem[];
  loading: boolean;
}

export function Podium({ items, loading }: PodiumProps) {
  if (loading && items.length === 0) {
    return (
      <div className="mb-4 grid grid-cols-3 items-end gap-2 sm:gap-4">
        {[0, 1, 2].map((index) => (
          <div key={index} className="card flex flex-col items-center gap-2 px-3 py-5">
            <Skeleton className="h-12 w-12 rounded-full" />
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-3 w-12" />
          </div>
        ))}
      </div>
    );
  }

  if (items.length === 0) return null;

  const order = [1, 0, 2];
  const entries = order.map((position) => items[position]).filter((item): item is LeaderboardItem => Boolean(item));

  return (
    <div className="mb-4 grid grid-cols-3 items-end gap-2 sm:gap-4">
      {entries.map((item) => {
        const isFirst = item.rank === 1;
        return (
          <article
            key={item.clientId}
            className={`flex min-w-0 flex-col items-center rounded-xl border px-2 pb-4 text-center sm:px-3 ${
              isFirst
                ? 'border-accent/50 bg-accent/[0.07] pt-4 shadow-card sm:pb-6'
                : 'border-line bg-card pt-4 shadow-card'
            }`}
          >
            {isFirst ? (
              <Crown size={18} className="mb-1 text-accent" aria-hidden="true" />
            ) : (
              <span className="mb-1 text-[11px] font-medium text-muted tabular-nums">{formatRank(item.rank)}</span>
            )}
            <span
              className={`flex items-center justify-center rounded-full font-semibold text-white ${
                isFirst ? 'h-14 w-14 text-lg' : 'h-11 w-11 text-base'
              }`}
              style={{ backgroundColor: avatarColor(item.clientId || item.displayName) }}
              aria-hidden="true"
            >
              {avatarInitial(item.displayName)}
            </span>
            <p className="mt-2 w-full truncate text-sm font-medium text-ink" title={item.displayName}>
              {item.displayName || '未命名用户'}
            </p>
            <p
              className={`mt-0.5 w-full truncate font-semibold text-ink tabular-nums ${
                isFirst ? 'text-base' : 'text-sm'
              }`}
              title={`${formatExact(item.totalTokens)} Tokens`}
            >
              {formatTokens(item.totalTokens)}
            </p>
            <p className="mt-1 w-full truncate text-[11px] text-muted" title={item.topModel || '暂无模型'}>
              {item.topModel || '暂无模型'}
            </p>
          </article>
        );
      })}
    </div>
  );
}
