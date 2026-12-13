import { DatabaseZap, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AnalysisResultPayload } from '../../types/diagnostics';

export function InsufficientDataView({
  analysis,
}: {
  analysis: AnalysisResultPayload;
}) {
  return (
    <section
      aria-label="Insufficient data notice"
      className="rounded-2xl p-6 sm:p-8 text-center max-w-2xl mx-auto space-y-4"
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-strong)',
      }}
    >
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          color: 'var(--text-muted)',
          border: '1px solid var(--border)',
        }}
      >
        <DatabaseZap className="w-6 h-6" />
      </div>
      <h2
        className="font-display text-xl font-bold"
        style={{ color: 'var(--text-primary)' }}
      >
        Insufficient telemetry data for reliable evaluation
      </h2>
      <p
        className="text-sm leading-relaxed"
        style={{ color: 'var(--text-secondary)' }}
      >
        The active log (<code className="font-mono">{analysis.sourceFileName}</code>) contains only{' '}
        <strong className="font-mono">{analysis.telemetry.length}</strong> sample interval(s) across{' '}
        <strong className="font-mono">{analysis.parametersAnalysed}</strong> sensor channel(s). Wheelie requires at least 5 intervals across 2 or more sensors before issuing anomaly suggestions.
      </p>
      <div className="pt-2">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg"
          style={{
            backgroundColor: 'var(--accent-solid)',
            color: 'var(--accent-contrast)',
          }}
        >
          <Upload className="w-4 h-4" />
          Upload Complete OBD-II CSV
        </Link>
      </div>
    </section>
  );
}
