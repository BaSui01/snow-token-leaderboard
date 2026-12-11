import { useCallback, useEffect, useMemo, useState } from 'react';
import type { GlobalStats, LeaderboardItem, LeaderboardResponse, Range, RankResponse, SortBy } from './types';
import { describeError, fetchGlobalStats, fetchLeaderboard, fetchRank, isAbortError } from './lib/api';
import { PAGE_SIZE, SEARCH_DEBOUNCE_MS } from './lib/constants';
import { useDebouncedValue } from './hooks/useDebouncedValue';
import { useTheme } from './hooks/useTheme';
import { TopNav } from './components/TopNav';
import { ErrorBar } from './components/ui';
import { KpiCards } from './components/KpiCards';
import { Podium } from './components/Podium';
import { LeaderboardTable } from './components/LeaderboardTable';
import { TrendChart } from './components/TrendChart';

export default function App() {
  const { mode, resolved, cycleTheme } = useTheme();
  const me = useMemo(() => {
    const value = new URLSearchParams(window.location.search).get('me');
    return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
  }, []);

  const [range, setRange] = useState<Range>('7d');
  const [sortBy, setSortBy] = useState<SortBy>('total_tokens');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS);
  const [page, setPage] = useState(1);
  const [excludeCache, setExcludeCache] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);

  const [globalStats, setGlobalStats] = useState<GlobalStats | null>(null);
  const [topItems, setTopItems] = useState<LeaderboardItem[]>([]);
  const [board, setBoard] = useState<LeaderboardResponse | null>(null);
  const [myRank, setMyRank] = useState<RankResponse | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [boardLoading, setBoardLoading] = useState(true);
  const [meLoading, setMeLoading] = useState(false);
  const [statsError, setStatsError] = useState('');
  const [boardError, setBoardError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    setStatsLoading(true);
    setStatsError('');
    if (me) {
      setMyRank(null);
      setMeLoading(true);
    } else {
      setMeLoading(false);
    }

    const requests: Array<Promise<unknown>> = [
      fetchGlobalStats(range, controller.signal).then((data) => {
        if (!cancelled) setGlobalStats(data);
      }),
      fetchLeaderboard({ range, sortBy: 'total_tokens', page: 1, pageSize: 3 }, controller.signal).then((data) => {
        if (!cancelled) setTopItems(Array.isArray(data.items) ? data.items : []);
      })
    ];

    if (me) {
      requests.push(
        fetchRank(me, range, controller.signal)
          .then((data) => {
            if (!cancelled) setMyRank(data);
          })
          .catch((error: unknown) => {
            if (!cancelled && !isAbortError(error)) setMyRank(null);
          })
          .finally(() => {
            if (!cancelled) setMeLoading(false);
          })
      );
    }

    void Promise.allSettled(requests).then((results) => {
      if (cancelled) return;
      const rejected = results.filter(
        (result): result is PromiseRejectedResult => result.status === 'rejected' && !isAbortError(result.reason)
      );
      if (rejected.length > 0) {
        setStatsError(`部分数据加载失败：${describeError(rejected[0].reason)}`);
      }
      setStatsLoading(false);
    });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [range, refreshToken, me]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    setBoardLoading(true);
    setBoardError('');

    fetchLeaderboard({ range, sortBy, search, page, pageSize: PAGE_SIZE }, controller.signal)
      .then((data) => {
        if (!cancelled) setBoard(data);
      })
      .catch((error: unknown) => {
        if (!cancelled && !isAbortError(error)) setBoardError(describeError(error));
      })
      .finally(() => {
        if (!cancelled) setBoardLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [range, sortBy, search, page, refreshToken]);

  const handleRangeChange = useCallback((next: Range) => {
    setRange(next);
    setPage(1);
  }, []);

  const handleSortBy = useCallback((next: SortBy) => {
    setSortBy(next);
    setPage(1);
  }, []);

  const handleSearchInput = useCallback((next: string) => {
    setSearchInput(next);
    setPage(1);
  }, []);

  const handlePageChange = useCallback((next: number) => {
    setPage(next);
  }, []);

  const handleRefresh = useCallback(() => {
    setRefreshToken((token) => token + 1);
  }, []);

  const toggleExcludeCache = useCallback(() => {
    setExcludeCache((value) => !value);
  }, []);

  const refreshing = statsLoading || boardLoading;
  const errorMessage = Array.from(new Set([statsError, boardError].filter((message) => message.length > 0))).join('；');
  const daily = globalStats?.daily ?? [];

  return (
    <div className="min-h-screen bg-page">
      <TopNav
        range={range}
        onRangeChange={handleRangeChange}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        themeMode={mode}
        resolvedTheme={resolved}
        onCycleTheme={cycleTheme}
      />
      <main className="mx-auto flex max-w-[1240px] flex-col gap-4 px-4 pb-10 pt-4 sm:gap-5 sm:px-6 sm:pt-5">
        {errorMessage.length > 0 ? (
          <ErrorBar message={errorMessage} onRetry={handleRefresh} retrying={refreshing} />
        ) : null}

        <KpiCards stats={globalStats} loading={statsLoading} />

        <div>
          {statsLoading || topItems.length > 0 ? (
            <div className="mb-2 flex items-baseline gap-2">
              <h2 className="text-sm font-semibold text-ink">领奖台</h2>
              <span className="text-xs text-muted">按总 Tokens 排名</span>
            </div>
          ) : null}
          <Podium items={topItems} loading={statsLoading} />
          <LeaderboardTable
            board={board}
            loading={boardLoading}
            range={range}
            sortBy={sortBy}
            onSortBy={handleSortBy}
            searchInput={searchInput}
            onSearchInput={handleSearchInput}
            page={page}
            onPageChange={handlePageChange}
            me={me}
            myRank={myRank}
            meLoading={meLoading}
          />
        </div>

        <TrendChart
          daily={daily}
          excludeCache={excludeCache}
          onToggleExclude={toggleExcludeCache}
          theme={resolved}
          loading={statsLoading}
        />

        <footer className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-muted">
          <span>数据来自 Snow App 客户端上报，按服务端口径聚合，仅含用量数值</span>
          <span className="tabular-nums">
            {globalStats ? `区间 ${globalStats.firstDate} 至 ${globalStats.lastDate}` : ''}
          </span>
        </footer>
      </main>
    </div>
  );
}
