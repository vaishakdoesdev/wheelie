import { AlertCircle, RefreshCw } from 'lucide-react';

interface ErrorStateProps {
  title: string;
  message: string;
  actionLabel?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title,
  message,
  actionLabel = 'Try Again',
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      className="rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      role="alert"
      style={{
        backgroundColor: 'var(--status-critical-soft)',
        border: '1px solid var(--status-critical)',
      }}
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          className="w-5 h-5 mt-0.5 shrink-0"
          style={{ color: 'var(--status-critical)' }}
        />
        <div>
          <h4
            className="text-sm font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {title}
          </h4>
          <p
            className="text-sm mt-1 leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            {message}
          </p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg shrink-0 cursor-pointer whitespace-nowrap"
          style={{
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-strong)',
          }}
        >
          <RefreshCw className="w-4 h-4" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}
