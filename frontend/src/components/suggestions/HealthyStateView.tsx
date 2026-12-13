import { CheckCircle2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AnalysisResultPayload, UnitSystem } from '../../types/diagnostics';
import { SENSOR_DEFINITIONS } from '../../utils/obdParser';
import { formatSensorReading } from '../../utils/units';

interface HealthyStateViewProps {
  analysis: AnalysisResultPayload;
  units: UnitSystem;
}

export function HealthyStateView({ analysis, units }: HealthyStateViewProps) {
  const formattedDate = new Date(analysis.analysedAt).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  const normalStats = analysis.sensorStats.filter(
    (s) => s.available && s.status === 'normal'
  );

  return (
    <section
      aria-label="Healthy telemetry summary"
      className="rounded-2xl p-6 sm:p-8 space-y-6"
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--status-healthy)',
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--status-healthy-soft)',
              color: 'var(--status-healthy)',
            }}
          >
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h2
              className="font-display text-xl sm:text-2xl font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              Your vehicle&apos;s analysed parameters are looking good!
            </h2>
            <p
              className="mt-1.5 text-sm leading-relaxed max-w-2xl"
              style={{ color: 'var(--text-secondary)' }}
            >
              All {normalStats.length} analysed OBD-II channels in{' '}
              <span className="font-mono">{analysis.sourceFileName}</span> remained
              within their configured reference bounds throughout the recorded drive.
            </p>
            <p
              className="mt-2 text-xs font-mono tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              Analysed on {formattedDate} · {analysis.telemetry.length} telemetry samples
            </p>
          </div>
        </div>

        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg shrink-0 whitespace-nowrap self-start"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-strong)',
          }}
        >
          Inspect Telemetry Curves
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Parameters within expected ranges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
        {normalStats.map((stat) => {
          const def = SENSOR_DEFINITIONS[stat.key];
          return (
            <div
              key={stat.key}
              className="p-4 rounded-xl"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-xs font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {def.label}
                </span>
                <span
                  className="text-[11px] font-medium"
                  style={{ color: 'var(--status-healthy)' }}
                >
                  Within Range
                </span>
              </div>
              <p
                className="mt-2 font-mono tabular-nums text-sm"
                style={{ color: 'var(--text-secondary)' }}
              >
                Avg {formatSensorReading(stat.key, stat.average, units)} · Peak{' '}
                {formatSensorReading(stat.key, stat.max, units)}
              </p>
            </div>
          );
        })}
      </div>

      <p
        className="text-xs leading-relaxed pt-3"
        style={{
          color: 'var(--text-muted)',
          borderTop: '1px solid var(--border)',
        }}
      >
        Important note: Normal OBD-II sensor logs reflect healthy readings for the monitored channels during this trip, and do not guarantee that unmonitored mechanical wear items (such as brakes, suspension, or tyres) are defect-free. Continue regular scheduled maintenance.
      </p>
    </section>
  );
}
