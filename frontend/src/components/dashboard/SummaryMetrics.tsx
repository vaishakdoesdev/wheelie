import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Gauge,
  SlidersHorizontal,
} from 'lucide-react';
import type { AnalysisResultPayload } from '../../types/diagnostics';

export function SummaryMetrics({
  analysis,
}: {
  analysis: AnalysisResultPayload;
}) {
  const scoreDisplay =
    analysis.illustrativeHealthScore !== null
      ? `${analysis.illustrativeHealthScore} / 100`
      : 'N/A';

  const scoreTone =
    analysis.overallStatus === 'critical'
      ? 'var(--status-critical)'
      : analysis.overallStatus === 'attention'
      ? 'var(--status-warning)'
      : analysis.overallStatus === 'healthy'
      ? 'var(--status-healthy)'
      : 'var(--text-muted)';

  const cards = [
    {
      label: 'Health index',
      value: scoreDisplay,
      sublabel: analysis.isDemoData
        ? 'Sample estimate · Not a mechanic diagnosis'
        : 'Rule-based telemetry score',
      icon: Gauge,
      color: scoreTone,
    },
    {
      label: 'Items to check',
      value: String(analysis.anomalies.length),
      sublabel:
        analysis.anomalies.length === 0
          ? 'No unusual spikes found'
          : 'Highlighted on chart below',
      icon: AlertTriangle,
      color:
        analysis.anomalies.length > 0
          ? 'var(--status-warning)'
          : 'var(--status-healthy)',
    },
    {
      label: 'Sensors checked',
      value: `${analysis.parametersAnalysed} / 7`,
      sublabel:
        analysis.missingSensors.length > 0
          ? `${analysis.missingSensors.length} channel(s) not in file`
          : 'All 7 standard channels present',
      icon: SlidersHorizontal,
      color: 'var(--text-primary)',
    },
    {
      label: 'Healthy sensors',
      value: String(analysis.normalParametersCount),
      sublabel: 'Stayed within normal ranges',
      icon: CheckCircle2,
      color: 'var(--status-healthy)',
    },
    {
      label: 'Flagged sensors',
      value: String(analysis.abnormalParametersCount),
      sublabel:
        analysis.abnormalParametersCount > 0
          ? 'Rose above normal limits'
          : 'Zero sensors above limits',
      icon: Activity,
      color:
        analysis.abnormalParametersCount > 0
          ? 'var(--status-warning)'
          : 'var(--text-muted)',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="surface-card p-4 sm:p-5 flex flex-col justify-between theme-transition"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-xs font-medium"
                style={{ color: 'var(--text-muted)' }}
              >
                {card.label}
              </span>
              <Icon
                className="w-4 h-4 shrink-0"
                style={{ color: card.color }}
                aria-hidden="true"
              />
            </div>
            <p
              className="mt-3 font-mono tabular-nums text-2xl font-bold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              {card.value}
            </p>
            <p
              className="mt-1.5 text-xs leading-snug"
              style={{ color: 'var(--text-secondary)' }}
            >
              {card.sublabel}
            </p>
          </div>
        );
      })}
    </div>
  );
}
