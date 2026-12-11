import { ArrowDown, ArrowUpDown, ChevronLeft, ChevronRight, Crosshair, Search } from 'lucide-react';
import type { LeaderboardResponse, Range, RankResponse, SortBy } from '../types';
import { formatDateTime, formatExact, formatPercent, formatRank, formatTokens, toNumber } from '../lib/format';
import { avatarColor, avatarInitial } from '../lib/avatar';
import { PAGE_SIZE } from '../lib/constants';
import { EmptyState, Skeleton } from './ui';

const SORT_OPTIONS: Array<{ value: SortBy; label: string }> = [
  { value: 'total_tokens', label: '总 Tokens' },
  { value: 'output_tokens', label: '输出 Tokens' },
  { value: 'requests', label: '请求数' },
  { value: 'cache_hit_rate', label: '缓存命中率' }
];

const RANGE_LABELS: Record<Range, string> = {
  today: '今日',
  '7d': '近 7 天',
  '30d': '近 30 天',
  all: '全部时间'
};

interface SortHeaderProps {
  label: string;
  value: SortBy;
  sortBy: SortBy;
  onSort: (value: SortBy) => void;
  align?: 'left' | 'right';
}

function SortHeader({ label, value, sortBy, onSort, align = 'right' }: SortHeaderProps) {
  const active = sortBy === value;
  return (
    <th
      scope="col"
      aria-sort={active ? 'descending' : 'none'}
      className={`px-3 py-2 font-medium ${align === 'right' ? 'text-right' : 'text-left'}`}
    >
      <button
        type="button"
        onClick={() => onSort(value)}
        title={`按${label}降序排序`}
        className={`inline-flex items-center gap-1 transition-colors ${
          active ? 'text-accent' : 'text-muted hover:text-ink'
        }`}
      >
        {label}
        {active ? (
          <ArrowDown size={12} aria-hidden="true" />
        ) : (
          <ArrowUpDown size={12} aria-hidden="true" />
        )}
      </button>
    </th>
  );
}

interface LeaderboardTableProps {
  board: LeaderboardResponse | null;
  loading: boolean;
  range: Range;
  sortBy: SortBy;
  onSortBy: (value: SortBy) => void;
  searchInput: string;
  onSearchInput: (value: string) => void;
  page: number;
  onPageChange: (page: number) => void;
  me: string | null;
  myRank: RankResponse | null;
  meLoading: boolean;
}

export function LeaderboardTable({
  board,
  loading,
  range,
  sortBy,
  onSortBy,
  searchInput,
  onSearchInput,
  page,
  onPageChange,
  me,
  myRank,
  meLoading
}: LeaderboardTableProps) {
  const items = board?.items ?? [];
  const total = toNumber(board?.total);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const trimmedSearch = searchInput.trim();
  const myRankValue = toNumber(myRank?.rank);
  const myTotalUsers = toNumber(myRank?.totalUsers);
  const meHasData = Boolean(myRank) && myRankValue >= 1 && myRankValue <= myTotalUsers;
  const locatePage = myRankValue > 0 ? Math.ceil(myRankValue / PAGE_SIZE) : 1;
  const canLocate = meHasData && sortBy === 'total_tokens' && trimmedSearch.length === 0 && locatePage !== currentPage;

  const renderSkeletonRows = () =>
    Array.from({ length: 6 }).map((_, index) => (
      <tr key={`skeleton-${index}`} className="border-b border-line/70">
        {Array.from({ length: 8 }).map((__, cellIndex) => (
          <td key={`skeleton-cell-${cellIndex}`} className="px-3 py-3">
            <Skeleton className={`h-4 ${cellIndex === 1 ? 'w-28' : 'w-16'}`} />
          </td>
        ))}
      </tr>
    ));

  return (
    <section className="card overflow-hidden" aria-labelledby="leaderboard-title">
      <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="leaderboard-title" className="text-sm font-semibold text-ink">
            用户排行榜
          </h2>
          <span className="rounded-full bg-panel px-2 py-0.5 text-[11px] text-muted tabular-nums">
            共 {total} 位用户
          </span>
          <span className="hidden text-xs text-muted sm:inline">{RANGE_LABELS[range]}</span>
          {loading ? <span className="text-[11px] font-medium text-accent">更新中</span> : null}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-60">
              <Search
                size={15}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => onSearchInput(event.target.value)}
                placeholder="搜索昵称"
                aria-label="按昵称搜索用户"
                className="h-9 w-full rounded-lg border border-line bg-page pl-8 pr-3 text-sm text-ink placeholder:text-muted/70"
              />
            </div>
            <label className="flex items-center gap-1.5 text-xs text-muted">
              <span className="hidden sm:inline">排序</span>
              <select
                value={sortBy}
                onChange={(event) => onSortBy(event.target.value as SortBy)}
                aria-label="排序方式"
                className="h-9 rounded-lg border border-line bg-page px-2 text-sm text-ink"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        {me ? (
          <div
            className={`flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
              meHasData
                ? 'border-accent/35 bg-accent/[0.07] text-ink'
                : 'border-line bg-panel text-muted'
            }`}
          >
            {meHasData ? (
              <>
                <span className="font-medium">你当前排名 {formatRank(myRankValue)}</span>
                <span className="text-muted">共 {myTotalUsers} 人参与 · 我的 Tokens {formatTokens(myRank?.myTokens)}</span>
                {canLocate ? (
                  <button
                    type="button"
                    onClick={() => onPageChange(locatePage)}
                    title="跳转到包含我的排名页"
                    className="text-btn ml-auto"
                  >
                    <Crosshair size={13} aria-hidden="true" />
                    定位到我
                  </button>
                ) : null}
              </>
            ) : meLoading && !myRank ? (
              <span>正在读取你的排名</span>
            ) : (
              <span>当前区间暂无你的数据</span>
            )}
          </div>
        ) : null}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[880px] border-collapse text-sm" aria-label="用户 Token 排行榜">
          <caption className="sr-only">
            {RANGE_LABELS[range]}用户 Token 用量排行，共 {total} 位用户，当前第 {currentPage} 页
          </caption>
          <thead>
            <tr className="border-b border-line bg-panel/60 text-xs">
              <th scope="col" className="w-16 px-3 py-2 text-left font-medium text-muted">
                排名
              </th>
              <th scope="col" className="min-w-[150px] px-3 py-2 text-left font-medium text-muted">
                昵称
              </th>
              <SortHeader label="总 Tokens" value="total_tokens" sortBy={sortBy} onSort={onSortBy} />
              <th scope="col" className="px-3 py-2 text-right font-medium text-muted">
                输入 / 输出
              </th>
              <SortHeader label="缓存命中率" value="cache_hit_rate" sortBy={sortBy} onSort={onSortBy} />
              <SortHeader label="总请求数" value="requests" sortBy={sortBy} onSort={onSortBy} />
              <th scope="col" className="px-3 py-2 text-left font-medium text-muted">
                主力模型
              </th>
              <th scope="col" className="px-3 py-2 text-left font-medium text-muted">
                最近同步时间
              </th>
            </tr>
          </thead>
          <tbody>
            {loading && items.length === 0 ? renderSkeletonRows() : null}
            {!loading && items.length === 0 ? (
              <tr>
                <td colSpan={8}>
                  <EmptyState
                    title={trimmedSearch.length > 0 ? '没有匹配的用户' : '当前区间暂无数据'}
                    hint={trimmedSearch.length > 0 ? '换个昵称关键词试试' : '等待客户端上报后刷新'}
                  />
                </td>
              </tr>
            ) : null}
            {items.map((item) => {
              const isMe = Boolean(me) && item.clientId === me;
              return (
                <tr
                  key={item.clientId}
                  className={`border-b border-line/70 transition-colors last:border-b-0 ${
                    isMe ? 'bg-accent/[0.08]' : 'hover:bg-panel/50'
                  }`}
                >
                  <td
                    className={`px-3 py-3 text-left tabular-nums ${
                      isMe ? 'border-l-2 border-l-accent text-ink' : 'text-muted'
                    }`}
                  >
                    <span className={item.rank <= 3 ? 'font-semibold text-ink' : ''}>{formatRank(item.rank)}</span>
                  </td>
                  <td className="max-w-[220px] px-3 py-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                        style={{ backgroundColor: avatarColor(item.clientId || item.displayName) }}
                        aria-hidden="true"
                      >
                        {avatarInitial(item.displayName)}
                      </span>
                      <span className="truncate font-medium text-ink" title={item.displayName}>
                        {item.displayName || '未命名用户'}
                      </span>
                      {isMe ? (
                        <span className="shrink-0 rounded bg-accent/15 px-1.5 py-0.5 text-[10px] font-medium text-accent">
                          我
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <span
                      className="font-medium text-ink tabular-nums"
                      title={`${formatExact(item.totalTokens)} Tokens`}
                    >
                      {formatTokens(item.totalTokens)}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right text-xs leading-5 text-muted tabular-nums">
                    <span className="block" title={`未缓存输入 ${formatExact(item.inputTokens)}`}>
                      入 {formatTokens(item.inputTokens)}
                    </span>
                    <span className="block" title={`输出 ${formatExact(item.outputTokens)}`}>
                      出 {formatTokens(item.outputTokens)}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums" title={`缓存读取 ${formatExact(item.cacheReadTokens)}`}>
                    {formatPercent(item.cacheHitRate)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums" title={`${formatExact(item.requests)} 次请求`}>
                    {formatTokens(item.requests)}
                  </td>
                  <td className="max-w-[180px] px-3 py-3">
                    <span className="block truncate text-xs text-muted" title={item.topModel || '暂无模型'}>
                      {item.topModel || '暂无模型'}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-xs text-muted tabular-nums">
                    {formatDateTime(item.lastReportedAt)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
        <p className="text-xs text-muted tabular-nums">
          共 {total} 位用户 · 每页 {PAGE_SIZE} 条
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            aria-label="上一页"
            title="上一页"
            className="icon-btn h-8 w-8"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <span className="text-xs text-muted tabular-nums">
            第 {currentPage} / {totalPages} 页
          </span>
          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            aria-label="下一页"
            title="下一页"
            className="icon-btn h-8 w-8"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
