import type { ReactNode } from 'react';
import { CircleAlert, RefreshCw } from 'lucide-react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return <section className={`card ${className}`}>{children}</section>;
}

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return <div className={`animate-pulse rounded-md bg-panel ${className}`} aria-hidden="true" />;
}

interface ErrorBarProps {
  message: string;
  onRetry: () => void;
  retrying: boolean;
}

export function ErrorBar({ message, onRetry, retrying }: ErrorBarProps) {
  return (
    <div
      role="alert"
      className="mb-4 flex flex-col gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
    >
      <span className="flex items-start gap-2">
        <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </span>
      <button
        type="button"
        onClick={onRetry}
        disabled={retrying}
        title="重新加载数据"
        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium transition-colors hover:bg-red-100 disabled:opacity-60 dark:border-red-900/60 dark:hover:bg-red-900/30"
      >
        <RefreshCw size={13} className={retrying ? 'animate-spin' : ''} aria-hidden="true" />
        重试
      </button>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  hint?: string;
  className?: string;
}

export function EmptyState({ title, hint, className = '' }: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center gap-1 py-10 text-center ${className}`}>
      <p className="text-sm font-medium text-ink">{title}</p>
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
