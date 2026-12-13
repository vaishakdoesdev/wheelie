import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import {
  Brush,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  AnomalySeverity,
  DiagnosticAnomaly,
  SensorKey,
  SensorSummaryStat,
  TelemetryDataPoint,
  UnitSystem,
} from '../../types/diagnostics';
import { ALL_SENSOR_KEYS, SENSOR_DEFINITIONS } from '../../utils/obdParser';
import { convertSensorValue, getSensorUnitLabel } from '../../utils/units';
import {
  extractChartAnnotations,
  sliceTelemetryByRange,
  type TimeRangePreset,
} from '../../utils/anomalyFilters';

interface SensorTelemetryChartProps {
  telemetry: TelemetryDataPoint[];
  sensorStats: SensorSummaryStat[];
  anomalies: DiagnosticAnomaly[];
  units: UnitSystem;
  selectedSensor: SensorKey;
  onSelectSensor: (sensor: SensorKey) => void;
  activeAnnotationId: string | null;
  onSelectAnnotation: (id: string | null) => void;
}

const TIME_RANGES: { id: TimeRangePreset; label: string }[] = [
  { id: 'all', label: 'Full trip' },
  { id: 'first-half', label: 'First half' },
  { id: 'second-half', label: 'Second half' },
  { id: 'peak-window', label: 'Peak window' },
  { id: 'last-15', label: 'Last 15' },
];

function getSeverityMeta(severity: AnomalySeverity) {
  switch (severity) {
    case 'critical':
      return {
        label: 'Critical warning',
        color: 'var(--status-critical)',
        bg: 'var(--status-critical-soft)',
        Icon: AlertOctagon,
      };
    case 'high':
      return {
        label: 'Needs attention',
        color: 'var(--status-warning)',
        bg: 'var(--status-warning-soft)',
        Icon: AlertTriangle,
      };
    case 'medium':
      return {
        label: 'Worth checking',
        color: 'var(--status-warning)',
        bg: 'var(--status-warning-soft)',
        Icon: AlertCircle,
      };
    default:
      return {
        label: 'For your awareness',
        color: 'var(--status-info)',
        bg: 'var(--status-info-soft)',
        Icon: Info,
      };
  }
}

export function SensorTelemetryChart({
  telemetry,
  sensorStats,
  anomalies,
  units,
  selectedSensor,
  onSelectSensor,
  activeAnnotationId,
  onSelectAnnotation,
}: SensorTelemetryChartProps) {
  const [timeRange, setTimeRange] = useState<TimeRangePreset>('all');
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  const activeDef = SENSOR_DEFINITIONS[selectedSensor];
  const activeStat = sensorStats.find((s) => s.key === selectedSensor);
  const unitLabel = getSensorUnitLabel(selectedSensor, units);

  const windowPoints = useMemo(
    () => sliceTelemetryByRange(telemetry, timeRange),
    [telemetry, timeRange]
  );

  const slicedData = useMemo(() => {
    return windowPoints.map((pt) => {
      const raw = pt[selectedSensor];
      return {
        timestamp: pt.timestamp,
        value:
          typeof raw === 'number'
            ? convertSensorValue(selectedSensor, raw, units)
            : null,
        rawMetric: typeof raw === 'number' ? raw : null,
      };
    });
  }, [windowPoints, selectedSensor, units]);

  const annotationWindows = useMemo(
    () => extractChartAnnotations(anomalies, windowPoints, selectedSensor),
    [anomalies, windowPoints, selectedSensor]
  );

  // Sync active annotation with selected sensor if sensor changes and has a matching anomaly
  const sensorAnomalies = useMemo(
    () => anomalies.filter((a) => a.sensor === selectedSensor),
    [anomalies, selectedSensor]
  );

  const activeAnnotation = useMemo(() => {
    if (activeAnnotationId) {
      const exact = anomalies.find((a) => a.id === activeAnnotationId);
      if (exact && exact.sensor === selectedSensor) return exact;
    }
    return sensorAnomalies[0] ?? null;
  }, [activeAnnotationId, anomalies, selectedSensor, sensorAnomalies]);

  useEffect(() => {
    setShowTechnicalDetails(false);
  }, [activeAnnotation?.id, selectedSensor]);

  const normalMinConverted = convertSensorValue(
    selectedSensor,
    activeDef.normalMin,
    units
  );
  const normalMaxConverted = convertSensorValue(
    selectedSensor,
    activeDef.normalMax,
    units
  );

  const numericValues = slicedData
    .map((d) => d.value)
    .filter((v): v is number => typeof v === 'number');

  const yMin =
    numericValues.length > 0
      ? Math.floor(Math.min(...numericValues, normalMinConverted) * 0.9)
      : 0;
  const yMax =
    numericValues.length > 0
      ? Math.ceil(Math.max(...numericValues, normalMaxConverted) * 1.08)
      : 100;

  const handleSelectAnnotatedMoment = (anomaly: DiagnosticAnomaly) => {
    onSelectSensor(anomaly.sensor);
    onSelectAnnotation(anomaly.id);
    // Ensure the anomaly window is visible if currently sliced out
    if (timeRange !== 'all') {
      setTimeRange('all');
    }
  };

  return (
    <section
      id="sensor-telemetry-section"
      aria-labelledby="sensor-chart-heading"
      className="surface-card overflow-hidden scroll-mt-20"
    >
      {/* Top Editorial Header + Time Range Selector */}
      <div
        className="px-5 sm:px-6 py-5 flex flex-col md:flex-row md:items-end justify-between gap-4"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        <div>
          <p
            className="text-xs font-medium"
            style={{ color: 'var(--text-muted)' }}
          >
            Interactive sensor story
          </p>
          <h2
            id="sensor-chart-heading"
            className="font-display text-xl font-bold mt-0.5"
            style={{ color: 'var(--text-primary)' }}
          >
            Annotated telemetry chart
          </h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            {activeDef.description}
          </p>
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg self-start"
          role="group"
          aria-label="Time range filter"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
          }}
        >
          {TIME_RANGES.map((range) => {
            const active = timeRange === range.id;
            return (
              <button
                key={range.id}
                type="button"
                onClick={() => setTimeRange(range.id)}
                className="px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: active ? 'var(--accent-solid)' : 'transparent',
                  color: active ? 'var(--accent-contrast)' : 'var(--text-secondary)',
                }}
              >
                {range.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Genius-Inspired Highlighted Moments Bar */}
      {anomalies.length > 0 && (
        <div
          className="px-5 sm:px-6 py-3.5 flex flex-wrap items-center gap-2.5"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <span
            className="text-xs font-semibold flex items-center gap-1.5 mr-1"
            style={{ color: 'var(--text-primary)' }}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Highlighted moments:
          </span>
          {anomalies.map((anm) => {
            const isActive = activeAnnotation?.id === anm.id;
            return (
              <button
                key={anm.id}
                type="button"
                data-active={isActive ? 'true' : 'false'}
                data-testid={`annotation-chip-${anm.sensor}`}
                onClick={() => handleSelectAnnotatedMoment(anm)}
                aria-pressed={isActive}
                className="annotation-mark px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer text-left flex items-center gap-2"
                style={{
                  border: isActive
                    ? '1px solid var(--annotation-stroke-active)'
                    : '1px solid var(--border-strong)',
                }}
              >
                <span>{anm.plainTitle}</span>
                <span className="font-mono tabular-nums text-[11px] opacity-80">
                  {anm.startTimestamp}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Editorial Two-Column Reader: Chart (Left) + Diagnostic Annotation Pane (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Sensor Tabs + Graph */}
        <div className="lg:col-span-8 p-5 sm:p-6 space-y-5">
          {/* Sensor Selector Tabs */}
          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="Select OBD-II sensor"
          >
            {ALL_SENSOR_KEYS.map((key) => {
              const def = SENSOR_DEFINITIONS[key];
              const stat = sensorStats.find((s) => s.key === key);
              const isSelected = selectedSensor === key;
              const isMissing = !stat?.available;
              const isAbnormal = stat?.status === 'abnormal';

              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    onSelectSensor(key);
                    const matching = anomalies.find((a) => a.sensor === key);
                    onSelectAnnotation(matching ? matching.id : null);
                  }}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5"
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--accent-solid)'
                      : 'var(--bg-elevated)',
                    color: isSelected
                      ? 'var(--accent-contrast)'
                      : isMissing
                      ? 'var(--text-muted)'
                      : 'var(--text-secondary)',
                    border: isSelected
                      ? '1px solid var(--border-strong)'
                      : '1px solid var(--border)',
                  }}
                >
                  <span>{def.shortLabel}</span>
                  {isAbnormal && (
                    <AlertTriangle
                      className="w-3.5 h-3.5 shrink-0"
                      style={{
                        color: isSelected
                          ? 'var(--accent-contrast)'
                          : 'var(--status-warning)',
                      }}
                      aria-label="Needs attention"
                    />
                  )}
                  {isMissing && (
                    <span className="font-mono text-[10px] opacity-75">N/A</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Reference Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span style={{ color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--text-primary)' }}>{activeDef.label}</strong> ({unitLabel})
              </span>
              <span
                className="inline-flex items-center gap-1.5 font-medium"
                style={{ color: 'var(--status-healthy)' }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-xs inline-block"
                  style={{ backgroundColor: 'var(--status-healthy)', opacity: 0.3 }}
                  aria-hidden="true"
                />
                Normal band: {normalMinConverted}–{normalMaxConverted} {unitLabel}
              </span>
              {annotationWindows.some((w) => w.isWithinSlice) && (
                <span
                  className="inline-flex items-center gap-1.5 font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-xs inline-block"
                    style={{
                      backgroundColor: 'var(--annotation-bg-active)',
                      border: '1px solid var(--annotation-stroke-active)',
                    }}
                    aria-hidden="true"
                  />
                  Highlighted anomaly window
                </span>
              )}
            </div>
            {activeStat?.available && activeStat.max !== null && (
              <span className="font-mono" style={{ color: 'var(--text-muted)' }}>
                Peak:{' '}
                <strong style={{ color: 'var(--text-primary)' }}>
                  {convertSensorValue(selectedSensor, activeStat.max, units)} {unitLabel}
                </strong>
              </span>
            )}
          </div>

          {/* Chart Area or Authentic Missing Sensor Empty State */}
          {!activeStat?.available || numericValues.length === 0 ? (
            <div
              className="h-[320px] rounded-lg flex flex-col items-center justify-center text-center p-6"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px dashed var(--border-strong)',
              }}
            >
              <AlertCircle
                className="w-8 h-8 mb-3"
                style={{ color: 'var(--text-muted)' }}
              />
              <h3
                className="font-display text-base font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                No {activeDef.label.toLowerCase()} readings in this file
              </h3>
              <p
                className="text-sm mt-1.5 max-w-md leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                We never guess missing sensor data. Upload an OBD-II CSV that includes a{' '}
                <code className="font-mono text-xs">{selectedSensor}</code> column to inspect it here.
              </p>
            </div>
          ) : (
            <div className="h-[340px] w-full" data-testid="sensor-telemetry-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={slicedData}
                  margin={{ top: 14, right: 18, left: 4, bottom: 8 }}
                >
                  <CartesianGrid
                    stroke="var(--chart-grid)"
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  {/* Normal Reference Band */}
                  <ReferenceArea
                    y1={normalMinConverted}
                    y2={normalMaxConverted}
                    fill="var(--status-healthy)"
                    fillOpacity={0.07}
                  />

                  {/* Genius-Inspired Annotated Anomaly Time Windows */}
                  {annotationWindows
                    .filter((w) => w.isWithinSlice)
                    .map((w) => {
                      const isActive = activeAnnotation?.id === w.anomaly.id;
                      return (
                        <ReferenceArea
                          key={w.anomaly.id}
                          x1={w.x1}
                          x2={w.x2}
                          fill={
                            isActive
                              ? 'var(--annotation-band-active)'
                              : 'var(--annotation-band-rest)'
                          }
                          stroke={
                            isActive
                              ? 'var(--annotation-stroke-active)'
                              : 'var(--border-strong)'
                          }
                          strokeDasharray="4 3"
                          strokeWidth={isActive ? 1.5 : 1}
                          onClick={() => onSelectAnnotation(w.anomaly.id)}
                          style={{ cursor: 'pointer' }}
                        />
                      );
                    })}

                  <ReferenceLine
                    y={normalMaxConverted}
                    stroke="var(--status-warning)"
                    strokeDasharray="4 4"
                    strokeOpacity={0.75}
                  />

                  <XAxis
                    dataKey="timestamp"
                    tick={{
                      fill: 'var(--text-muted)',
                      fontSize: 11,
                      fontFamily: 'JetBrains Mono',
                    }}
                    tickLine={false}
                    axisLine={{ stroke: 'var(--border)' }}
                    minTickGap={28}
                  />
                  <YAxis
                    domain={[yMin, yMax]}
                    tick={{
                      fill: 'var(--text-muted)',
                      fontSize: 11,
                      fontFamily: 'JetBrains Mono',
                    }}
                    tickLine={false}
                    axisLine={{ stroke: 'var(--border)' }}
                    width={54}
                    unit={` ${unitLabel}`}
                  />

                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const val = payload[0].value as number | null;
                      if (val === null || val === undefined) return null;
                      const isHigh = val > normalMaxConverted;
                      return (
                        <div
                          className="rounded-lg px-3.5 py-2.5 text-xs"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            border: '1px solid var(--border-strong)',
                            boxShadow: 'var(--shadow-floating)',
                          }}
                        >
                          <p
                            className="font-mono text-[11px] tabular-nums"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Time · {label}
                          </p>
                          <p
                            className="font-mono tabular-nums text-sm font-semibold mt-1"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {val} {unitLabel}
                          </p>
                          <p
                            className="mt-1 font-medium"
                            style={{
                              color: isHigh
                                ? 'var(--status-warning)'
                                : 'var(--status-healthy)',
                            }}
                          >
                            {isHigh
                              ? `Above normal limit (${normalMaxConverted} ${unitLabel})`
                              : 'Within normal operating range'}
                          </p>
                        </div>
                      );
                    }}
                  />

                  <Line
                    type="monotone"
                    dataKey="value"
                    name={activeDef.label}
                    stroke="var(--chart-line-primary)"
                    strokeWidth={2.25}
                    dot={{
                      r: 2.5,
                      fill: 'var(--chart-line-primary)',
                      strokeWidth: 0,
                    }}
                    activeDot={{
                      r: 5,
                      fill: 'var(--annotation-bg-active)',
                      stroke: 'var(--text-primary)',
                      strokeWidth: 2,
                    }}
                    connectNulls={false}
                    isAnimationActive={false}
                  />

                  {/* Highlighted Peak Marker on Active Annotation */}
                  {annotationWindows
                    .filter((w) => w.isWithinSlice && w.peakY !== null)
                    .map((w) => {
                      const convertedPeak = convertSensorValue(
                        selectedSensor,
                        w.peakY!,
                        units
                      );
                      return (
                        <ReferenceDot
                          key={`dot-${w.anomaly.id}`}
                          x={w.peakX}
                          y={convertedPeak}
                          r={6}
                          fill="var(--annotation-bg-active)"
                          stroke="var(--annotation-text-active)"
                          strokeWidth={2}
                          onClick={() => onSelectAnnotation(w.anomaly.id)}
                          style={{ cursor: 'pointer' }}
                        />
                      );
                    })}

                  {slicedData.length > 10 && (
                    <Brush
                      dataKey="timestamp"
                      height={22}
                      stroke="var(--border-strong)"
                      fill="var(--bg-elevated)"
                      travellerWidth={8}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Right: Genius-Inspired Editorial Diagnostic Annotation Rail */}
        <aside
          aria-label="Diagnostic annotation explanation"
          data-testid="diagnostic-annotation-panel"
          className="lg:col-span-4 p-5 sm:p-6 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-[var(--border)]"
          style={{
            backgroundColor: 'var(--bg-elevated)',
          }}
        >
          {activeAnnotation ? (
            (() => {
              const sev = getSeverityMeta(activeAnnotation.severity);
              const SevIcon = sev.Icon;
              const anmDef = SENSOR_DEFINITIONS[activeAnnotation.sensor];
              const anmUnit = getSensorUnitLabel(activeAnnotation.sensor, units);
              const anmPeak = convertSensorValue(
                activeAnnotation.sensor,
                activeAnnotation.observedMetricValue,
                units
              );
              const anmMin = convertSensorValue(
                activeAnnotation.sensor,
                anmDef.normalMin,
                units
              );
              const anmMax = convertSensorValue(
                activeAnnotation.sensor,
                anmDef.normalMax,
                units
              );
              return (
                <div className="space-y-4">
                  {/* Editorial Kicker + Severity (Icon + Label) */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--annotation-bg-active)',
                        color: 'var(--annotation-text-active)',
                        border: '1px solid var(--annotation-stroke-active)',
                      }}
                    >
                      Diagnostic annotation
                    </span>
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold"
                      style={{
                        backgroundColor: sev.bg,
                        color: sev.color,
                      }}
                    >
                      <SevIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {sev.label}
                    </span>
                  </div>

                  {/* Plain-English Headline & Summary */}
                  <div>
                    <h3
                      className="font-display text-lg font-bold leading-snug"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {activeAnnotation.plainTitle}
                    </h3>
                    <p
                      className="text-sm mt-2 leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {activeAnnotation.plainSummary}
                    </p>
                  </div>

                  {/* Evidence Comparison Strip */}
                  <div
                    className="grid grid-cols-2 gap-3 p-3.5 rounded-lg"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div>
                      <p
                        className="text-[11px] font-medium"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Peak recorded
                      </p>
                      <p
                        className="text-sm font-mono font-bold tabular-nums mt-0.5 whitespace-nowrap"
                        style={{ color: sev.color }}
                      >
                        {anmPeak} {anmUnit}
                      </p>
                    </div>
                    <div>
                      <p
                        className="text-[11px] font-medium"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Normal range
                      </p>
                      <p
                        className="text-sm font-mono font-semibold tabular-nums mt-0.5 whitespace-nowrap"
                        style={{ color: 'var(--status-healthy)' }}
                      >
                        {anmMin}–{anmMax} {anmUnit}
                      </p>
                    </div>
                    <div
                      className="col-span-2 pt-2 flex items-center justify-between text-xs"
                      style={{ borderTop: '1px solid var(--border)' }}
                    >
                      <span style={{ color: 'var(--text-muted)' }}>Time window</span>
                      <span
                        className="font-mono tabular-nums font-medium"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {activeAnnotation.timestampRange}
                      </span>
                    </div>
                  </div>

                  {/* Practical Next Checks */}
                  <div>
                    <p
                      className="text-xs font-semibold mb-2"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Recommended checks
                    </p>
                    <ul className="space-y-1.5">
                      {activeAnnotation.recommendedChecks.slice(0, 3).map((check, i) => (
                        <li
                          key={i}
                          className="text-xs leading-relaxed flex items-start gap-2"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <span
                            className="font-mono font-semibold shrink-0"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {i + 1}.
                          </span>
                          <span>{check}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Progressive Disclosure: Technical Details */}
                  <div style={{ borderTop: '1px solid var(--border)' }} className="pt-3">
                    <button
                      type="button"
                      aria-expanded={showTechnicalDetails}
                      onClick={() => setShowTechnicalDetails((v) => !v)}
                      className="w-full flex items-center justify-between text-xs font-semibold py-1 cursor-pointer"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <span>Technical details &amp; possible causes</span>
                      {showTechnicalDetails ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    {showTechnicalDetails && (
                      <div className="mt-2.5 space-y-3 text-xs">
                        <p
                          className="leading-relaxed"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {activeAnnotation.observation} {activeAnnotation.flagReason}
                        </p>
                        <ul className="space-y-1 pl-4 list-disc" style={{ color: 'var(--text-secondary)' }}>
                          {activeAnnotation.potentialCauses.map((cause, i) => (
                            <li key={i}>{cause}</li>
                          ))}
                        </ul>
                        {activeAnnotation.manualReference && (
                          <div
                            className="p-2.5 rounded-md flex items-start gap-2"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              border: '1px solid var(--border)',
                            }}
                          >
                            <BookOpen
                              className="w-3.5 h-3.5 mt-0.5 shrink-0"
                              style={{ color: 'var(--text-muted)' }}
                            />
                            <div>
                              <p
                                className="font-semibold"
                                style={{ color: 'var(--text-primary)' }}
                              >
                                {activeAnnotation.manualReference.section} ({activeAnnotation.manualReference.page})
                              </p>
                              <p
                                className="mt-0.5 leading-relaxed"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                {activeAnnotation.manualReference.excerpt}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Contextual Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Link
                      to={`/chat?q=${encodeURIComponent(
                        `Explain why ${activeAnnotation.sensorLabel.toLowerCase()} was flagged (${activeAnnotation.observedReading})`
                      )}`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--accent-solid)',
                        color: 'var(--accent-contrast)',
                        border: '1px solid var(--border-strong)',
                      }}
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Ask in Chat
                    </Link>
                    <Link
                      to="/suggestions"
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-strong)',
                      }}
                    >
                      Full checklist
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="flex flex-col justify-center h-full py-6 space-y-4">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center"
                style={{
                  backgroundColor: 'var(--status-healthy-soft)',
                  color: 'var(--status-healthy)',
                }}
              >
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3
                  className="font-display text-base font-bold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {activeDef.label} stayed steady
                </h3>
                <p
                  className="text-sm mt-1.5 leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  No unusual spikes were flagged for {activeDef.label.toLowerCase()} in this drive. Readings remained inside the normal{' '}
                  <span className="font-mono tabular-nums font-medium">
                    {normalMinConverted}–{normalMaxConverted} {unitLabel}
                  </span>{' '}
                  operating band.
                </p>
              </div>
              {anomalies.length > 0 && (
                <div className="pt-2">
                  <p
                    className="text-xs font-medium mb-2"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Jump to a highlighted finding:
                  </p>
                  <button
                    type="button"
                    onClick={() => handleSelectAnnotatedMoment(anomalies[0])}
                    className="annotation-mark px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer text-left w-full flex items-center justify-between gap-2"
                    style={{ border: '1px solid var(--border-strong)' }}
                  >
                    <span>{anomalies[0].plainTitle}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
