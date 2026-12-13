import { AlertTriangle, CheckCircle2, MinusCircle } from 'lucide-react';
import type {
  SensorKey,
  SensorSummaryStat,
  UnitSystem,
} from '../../types/diagnostics';
import { SENSOR_DEFINITIONS } from '../../utils/obdParser';
import {
  convertSensorValue,
  formatSensorReading,
  getSensorUnitLabel,
} from '../../utils/units';

interface ParameterSummaryTableProps {
  stats: SensorSummaryStat[];
  units: UnitSystem;
  selectedSensor?: SensorKey;
  onSelectSensor?: (sensor: SensorKey) => void;
}

export function ParameterSummaryTable({
  stats,
  units,
  selectedSensor,
  onSelectSensor,
}: ParameterSummaryTableProps) {
  return (
    <section
      aria-labelledby="param-summary-heading"
      className="surface-card overflow-hidden"
    >
      <div
        className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        <div>
          <h3
            id="param-summary-heading"
            className="font-display text-base font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            All sensor readings
          </h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Lowest, average, peak, and normal range for each monitored sensor. Select a row to inspect it on the chart.
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr
              className="text-xs font-medium"
              style={{
                borderBottom: '1px solid var(--border)',
                color: 'var(--text-muted)',
                backgroundColor: 'var(--bg-elevated)',
              }}
            >
              <th className="py-3 px-5 sm:px-6">Sensor</th>
              <th className="py-3 px-4 text-right">Lowest</th>
              <th className="py-3 px-4 text-right">Average</th>
              <th className="py-3 px-4 text-right">Peak</th>
              <th className="py-3 px-4 text-right">Normal range</th>
              <th className="py-3 px-5 sm:px-6 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)] text-sm">
            {stats.map((stat) => {
              const def = SENSOR_DEFINITIONS[stat.key];
              const unit = getSensorUnitLabel(stat.key, units);
              const refMin = convertSensorValue(stat.key, stat.normalMin, units);
              const refMax = convertSensorValue(stat.key, stat.normalMax, units);
              const isSelected = selectedSensor === stat.key;

              const statusMeta =
                stat.status === 'abnormal'
                  ? {
                      label: 'Needs attention',
                      color: 'var(--status-warning)',
                      Icon: AlertTriangle,
                    }
                  : stat.status === 'normal'
                  ? {
                      label: 'Healthy',
                      color: 'var(--status-healthy)',
                      Icon: CheckCircle2,
                    }
                  : {
                      label: 'Not in file',
                      color: 'var(--text-muted)',
                      Icon: MinusCircle,
                    };

              const StatusIcon = statusMeta.Icon;

              return (
                <tr
                  key={stat.key}
                  className="transition-colors"
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--accent-soft)'
                      : 'transparent',
                  }}
                >
                  <td className="py-3.5 px-5 sm:px-6">
                    {onSelectSensor ? (
                      <button
                        type="button"
                        onClick={() => onSelectSensor(stat.key)}
                        className="font-medium text-left hover:underline underline-offset-4 cursor-pointer"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {def.label}
                      </button>
                    ) : (
                      <span
                        className="font-medium"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {def.label}
                      </span>
                    )}
                  </td>
                  <td
                    className="py-3.5 px-4 text-right font-mono tabular-nums text-xs"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {formatSensorReading(stat.key, stat.min, units)}
                  </td>
                  <td
                    className="py-3.5 px-4 text-right font-mono tabular-nums text-xs"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {formatSensorReading(stat.key, stat.average, units)}
                  </td>
                  <td
                    className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {formatSensorReading(stat.key, stat.max, units)}
                  </td>
                  <td
                    className="py-3.5 px-4 text-right font-mono tabular-nums text-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {refMin}–{refMax} {unit}
                  </td>
                  <td className="py-3.5 px-5 sm:px-6 text-right text-xs font-semibold whitespace-nowrap">
                    <span
                      className="inline-flex items-center justify-end gap-1.5"
                      style={{ color: statusMeta.color }}
                    >
                      <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {statusMeta.label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
