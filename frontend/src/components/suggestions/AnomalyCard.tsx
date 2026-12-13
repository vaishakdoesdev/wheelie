import { useState } from 'react';
import {
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  BarChart3,
  BookOpen,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Info,
  MessageSquare,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { DiagnosticAnomaly, UnitSystem } from '../../types/diagnostics';
import { SENSOR_DEFINITIONS } from '../../utils/obdParser';
import { convertSensorValue, getSensorUnitLabel } from '../../utils/units';

interface AnomalyCardProps {
  anomaly: DiagnosticAnomaly;
  units: UnitSystem;
  manualAvailable: boolean;
}

export function AnomalyCard({
  anomaly,
  units,
  manualAvailable,
}: AnomalyCardProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);

  const def = SENSOR_DEFINITIONS[anomaly.sensor];
  const unitLabel = getSensorUnitLabel(anomaly.sensor, units);
  const convertedPeak = convertSensorValue(
    anomaly.sensor,
    anomaly.observedMetricValue,
    units
  );
  const convertedMin = convertSensorValue(anomaly.sensor, def.normalMin, units);
  const convertedMax = convertSensorValue(anomaly.sensor, def.normalMax, units);

  const severityMeta =
    anomaly.severity === 'critical'
      ? {
          label: 'Critical warning',
          color: 'var(--status-critical)',
          soft: 'var(--status-critical-soft)',
          Icon: AlertOctagon,
        }
      : anomaly.severity === 'high'
      ? {
          label: 'Needs attention',
          color: 'var(--status-warning)',
          soft: 'var(--status-warning-soft)',
          Icon: AlertTriangle,
        }
      : anomaly.severity === 'medium'
      ? {
          label: 'Worth checking',
          color: 'var(--status-warning)',
          soft: 'var(--status-warning-soft)',
          Icon: AlertCircle,
        }
      : {
          label: 'For your awareness',
          color: 'var(--status-info)',
          soft: 'var(--status-info-soft)',
          Icon: Info,
        };

  const SeverityIcon = severityMeta.Icon;

  return (
    <article className="surface-card p-6 space-y-5 theme-transition">
      {/* Header: Plain-English headline + clear severity icon & label */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold"
              style={{
                backgroundColor: severityMeta.soft,
                color: severityMeta.color,
              }}
            >
              <SeverityIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {severityMeta.label}
            </span>
            <span className="font-medium" style={{ color: 'var(--text-secondary)' }}>
              {anomaly.sensorLabel}
            </span>
            <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>
              ·
            </span>
            <span className="font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {anomaly.detectedDate}
            </span>
          </div>

          <h3
            className="font-display text-xl font-bold leading-snug"
            style={{ color: 'var(--text-primary)' }}
          >
            {anomaly.plainTitle}
          </h3>

          <p
            className="text-sm sm:text-[15px] leading-relaxed max-w-3xl"
            style={{ color: 'var(--text-secondary)' }}
          >
            {anomaly.plainSummary}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start">
          <Link
            to={`/dashboard?sensor=${anomaly.sensor}&annotation=${encodeURIComponent(anomaly.id)}`}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap"
            style={{
              backgroundColor: 'var(--annotation-bg-active)',
              color: 'var(--annotation-text-active)',
              border: '1px solid var(--annotation-stroke-active)',
            }}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            View on chart
          </Link>
          <Link
            to={`/chat?q=${encodeURIComponent(
              `Explain why ${anomaly.sensorLabel.toLowerCase()} was flagged (${convertedPeak} ${unitLabel}).`
            )}`}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Ask in Chat
          </Link>
        </div>
      </div>

      {/* Key Evidence Comparison Strip (Tabular Numerals) */}
      <div
        className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4"
        style={{
          borderTop: '1px solid var(--border)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Peak reading recorded
          </p>
          <p
            className="mt-1 font-mono tabular-nums text-lg font-bold"
            style={{ color: severityMeta.color }}
          >
            {convertedPeak} {unitLabel}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Normal operating range
          </p>
          <p
            className="mt-1 font-mono tabular-nums text-lg font-semibold"
            style={{ color: 'var(--status-healthy)' }}
          >
            {convertedMin}–{convertedMax} {unitLabel}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            When it happened
          </p>
          <p
            className="mt-1 font-mono tabular-nums text-lg font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {anomaly.timestampRange}
          </p>
        </div>
      </div>

      {/* Immediate Practical Checks (Always Visible, Easy to Act On) */}
      <div
        className="rounded-lg p-4 sm:p-5"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          border: '1px solid var(--border)',
        }}
      >
        <h4
          className="text-sm font-semibold flex items-center gap-2"
          style={{ color: 'var(--text-primary)' }}
        >
          <CheckSquare className="w-4 h-4 shrink-0" style={{ color: 'var(--text-primary)' }} />
          What to check first
        </h4>
        <ol className="mt-3 space-y-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
          {anomaly.recommendedChecks.map((check, idx) => (
            <li key={check} className="leading-relaxed flex items-start gap-2.5">
              <span
                className="font-mono tabular-nums text-xs font-semibold mt-0.5 shrink-0"
                style={{ color: 'var(--text-muted)' }}
              >
                {idx + 1}.
              </span>
              <span>{check}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Expandable Progressive Disclosure: Technical Details, Possible Causes & Manual Citation */}
      <div style={{ borderTop: '1px solid var(--border)' }} className="pt-3">
        <button
          type="button"
          aria-expanded={detailsOpen}
          onClick={() => setDetailsOpen((prev) => !prev)}
          className="w-full flex items-center justify-between gap-2 py-1.5 text-xs sm:text-sm font-semibold cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
        >
          <span>Technical details, possible causes &amp; manual reference</span>
          {detailsOpen ? (
            <ChevronUp className="w-4 h-4 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 shrink-0" />
          )}
        </button>

        {detailsOpen && (
          <div className="mt-4 space-y-5 text-sm">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="space-y-2">
                <h5
                  className="text-xs font-semibold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Sensor observation ({anomaly.name})
                </h5>
                <p
                  className="leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {anomaly.observation}
                </p>
                <p
                  className="text-xs leading-relaxed"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {anomaly.flagReason}
                </p>
              </div>

              <div className="space-y-2">
                <h5
                  className="text-xs font-semibold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Common possible causes (not confirmed failures)
                </h5>
                <ul
                  className="space-y-1.5 list-disc pl-4"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {anomaly.potentialCauses.map((cause) => (
                    <li key={cause} className="leading-snug">
                      {cause}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {anomaly.manualReference ? (
              <div
                className="rounded-lg p-4 flex items-start gap-3"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                <BookOpen
                  className="w-4 h-4 mt-0.5 shrink-0"
                  style={{ color: 'var(--text-primary)' }}
                />
                <div>
                  <p
                    className="text-xs font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Owner&apos;s manual · {anomaly.manualReference.section} ({anomaly.manualReference.page})
                  </p>
                  <p
                    className="mt-1 text-xs leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    &ldquo;{anomaly.manualReference.excerpt}&rdquo;
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {manualAvailable
                  ? 'No matching excerpt was found in the attached vehicle manual for this sensor.'
                  : 'Upload your vehicle manual PDF on the Home page to attach model-specific handbook references here.'}
              </p>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
