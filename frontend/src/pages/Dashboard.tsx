import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Fuel,
  Gauge,
  History,
  Info,
  Upload,
} from 'lucide-react';
import { useApp, type DemoScenarioId } from '../context/AppContext';
import { SummaryMetrics } from '../components/dashboard/SummaryMetrics';
import { SensorTelemetryChart } from '../components/charts/SensorTelemetryChart';
import { ParameterSummaryTable } from '../components/dashboard/ParameterSummaryTable';
import { formatDistance } from '../utils/units';
import { ALL_SENSOR_KEYS } from '../utils/obdParser';
import type { SensorKey } from '../types/diagnostics';

const DEMO_SCENARIOS: { id: DemoScenarioId; label: string }[] = [
  { id: 'attention', label: 'Attention demo' },
  { id: 'healthy', label: 'Healthy demo' },
  { id: 'critical', label: 'Critical demo' },
  { id: 'insufficient_data', label: 'Short log' },
];

export function Dashboard() {
  const {
    vehicle,
    activeAnalysis,
    analysisHistory,
    diagnosticActivity,
    preferences,
    applyDemoScenario,
    loadAnalysisFromHistory,
  } = useApp();

  const [searchParams] = useSearchParams();

  const pickDefaultSensor = (): SensorKey => {
    const paramSensor = searchParams.get('sensor') as SensorKey | null;
    if (paramSensor && ALL_SENSOR_KEYS.includes(paramSensor)) {
      return paramSensor;
    }
    const abnormal = activeAnalysis.sensorStats.find((s) => s.status === 'abnormal');
    if (abnormal) return abnormal.key;
    const available = activeAnalysis.sensorStats.find((s) => s.available);
    return available ? available.key : 'coolantTemp';
  };

  const [selectedSensor, setSelectedSensor] = useState<SensorKey>(pickDefaultSensor);
  const [activeAnnotationId, setActiveAnnotationId] = useState<string | null>(
    () => searchParams.get('annotation') ?? activeAnalysis.anomalies[0]?.id ?? null
  );

  // Sync sensor & annotation whenever activeAnalysis changes (e.g. switching demo scenario or history)
  useEffect(() => {
    const paramSensor = searchParams.get('sensor') as SensorKey | null;
    const paramAnnotation = searchParams.get('annotation');

    if (paramSensor && ALL_SENSOR_KEYS.includes(paramSensor)) {
      setSelectedSensor(paramSensor);
      if (paramAnnotation) {
        setActiveAnnotationId(paramAnnotation);
        return;
      }
    } else {
      const abnormal = activeAnalysis.sensorStats.find((s) => s.status === 'abnormal');
      const available = activeAnalysis.sensorStats.find((s) => s.available);
      setSelectedSensor(abnormal?.key ?? available?.key ?? 'coolantTemp');
    }

    setActiveAnnotationId(activeAnalysis.anomalies[0]?.id ?? null);
  }, [activeAnalysis.id, activeAnalysis.anomalies, activeAnalysis.sensorStats, searchParams]);

  const handleInspectSensor = (sensor: SensorKey, annotationId?: string) => {
    setSelectedSensor(sensor);
    const matched =
      annotationId ??
      activeAnalysis.anomalies.find((a) => a.sensor === sensor)?.id ??
      null;
    setActiveAnnotationId(matched);
    const chartEl = document.getElementById('sensor-telemetry-section');
    chartEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const statusMeta = {
    healthy: {
      label: 'Healthy — all checked sensors look steady',
      color: 'var(--status-healthy)',
      bg: 'var(--status-healthy-soft)',
      Icon: CheckCircle2,
    },
    attention: {
      label: 'Needs attention — unusual readings spotted',
      color: 'var(--status-warning)',
      bg: 'var(--status-warning-soft)',
      Icon: AlertTriangle,
    },
    critical: {
      label: 'Critical warning — check your vehicle promptly',
      color: 'var(--status-critical)',
      bg: 'var(--status-critical-soft)',
      Icon: AlertOctagon,
    },
    insufficient_data: {
      label: 'Short log — upload a longer drive for full analysis',
      color: 'var(--text-muted)',
      bg: 'var(--bg-elevated)',
      Icon: Info,
    },
  }[activeAnalysis.overallStatus];

  const StatusIcon = statusMeta.Icon;

  const formattedDate = new Date(activeAnalysis.analysedAt).toLocaleString(
    'en-US',
    {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }
  );

  return (
    <div className="space-y-8 pb-8">
      {/* Page Header & Scenario Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6" style={{ borderBottom: '1px solid var(--border)' }}>
        <div>
          <p
            className="text-xs font-mono tabular-nums"
            style={{ color: 'var(--text-muted)' }}
          >
            Active trip · {activeAnalysis.sourceFileName}
            {activeAnalysis.isDemoData ? ' (sample drive)' : ''}
          </p>
          <h1
            className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Vehicle health dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg"
            role="group"
            aria-label="Preview diagnostic states"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border)',
            }}
          >
            {DEMO_SCENARIOS.map((sc) => {
              const active =
                activeAnalysis.isDemoData &&
                activeAnalysis.overallStatus === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => applyDemoScenario(sc.id)}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: active
                      ? 'var(--accent-solid)'
                      : 'transparent',
                    color: active
                      ? 'var(--accent-contrast)'
                      : 'var(--text-secondary)',
                  }}
                >
                  {sc.label}
                </button>
              );
            })}
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <Upload className="w-3.5 h-3.5" />
            New upload
          </Link>
        </div>
      </div>

      {/* Vehicle Overview Strip */}
      <section
        aria-label="Vehicle overview"
        className="surface-card p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6"
      >
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Vehicle
          </p>
          <p
            className="mt-1 font-display text-base font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {vehicle.year} {vehicle.make} {vehicle.model}
          </p>
          <p
            className="mt-1 text-xs font-mono tabular-nums"
            style={{ color: 'var(--text-muted)' }}
          >
            VIN {vehicle.vinMasked} · {formatDistance(vehicle.odometerKm, preferences.units)}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
            <Gauge className="w-3.5 h-3.5" />
            Powertrain
          </p>
          <p
            className="mt-1 text-sm font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {vehicle.engine}
          </p>
          <p
            className="mt-1 text-xs flex items-center gap-1.5"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Fuel className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
            {vehicle.fuelType}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
            <Calendar className="w-3.5 h-3.5" />
            Last analysed
          </p>
          <p
            className="mt-1 text-sm font-semibold font-mono tabular-nums"
            style={{ color: 'var(--text-primary)' }}
          >
            {formattedDate}
          </p>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
            {activeAnalysis.manualAvailable
              ? `Manual linked: ${vehicle.manualFileName ?? 'Attached PDF'}`
              : 'No vehicle manual attached'}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Overall assessment
          </p>
          <div className="mt-1.5 flex items-start gap-2">
            <StatusIcon
              className="w-4 h-4 mt-0.5 shrink-0"
              style={{ color: statusMeta.color }}
              aria-hidden="true"
            />
            <p
              className="text-sm font-semibold leading-snug"
              style={{ color: statusMeta.color }}
            >
              {statusMeta.label}
            </p>
          </div>
          <Link
            to="/suggestions"
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-4"
            style={{ color: 'var(--text-primary)' }}
          >
            Review plain-English suggestions
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* Summary Metric Cards */}
      <SummaryMetrics analysis={activeAnalysis} />

      {/* Main Focal Annotated Telemetry Chart */}
      <SensorTelemetryChart
        telemetry={activeAnalysis.telemetry}
        sensorStats={activeAnalysis.sensorStats}
        anomalies={activeAnalysis.anomalies}
        units={preferences.units}
        selectedSensor={selectedSensor}
        onSelectSensor={setSelectedSensor}
        activeAnnotationId={activeAnnotationId}
        onSelectAnnotation={setActiveAnnotationId}
      />

      {/* Sensor Parameter Summary Table (click any row to inspect on chart) */}
      <ParameterSummaryTable
        stats={activeAnalysis.sensorStats}
        units={preferences.units}
        selectedSensor={selectedSensor}
        onSelectSensor={(sensor) => handleInspectSensor(sensor)}
      />

      {/* Bottom Grid: Recent Findings + Analysis History + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Findings */}
        <section
          aria-labelledby="recent-anomalies-heading"
          className="lg:col-span-5 surface-card p-5 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3
                id="recent-anomalies-heading"
                className="font-display text-base font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Highlighted findings
              </h3>
              <Link
                to="/suggestions"
                className="text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap underline underline-offset-4"
                style={{ color: 'var(--text-primary)' }}
              >
                All suggestions
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {activeAnalysis.anomalies.length === 0 ? (
              <div
                className="p-5 rounded-lg text-center"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border)',
                }}
              >
                {activeAnalysis.overallStatus === 'insufficient_data' ? (
                  <>
                    <Info
                      className="w-6 h-6 mx-auto mb-2"
                      style={{ color: 'var(--text-muted)' }}
                    />
                    <p
                      className="text-sm font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Need a longer drive log
                    </p>
                    <p
                      className="text-xs mt-1 leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Upload an OBD-II CSV with at least 5 intervals across 2+ sensors so we can check for unusual patterns.
                    </p>
                  </>
                ) : (
                  <>
                    <CheckCircle2
                      className="w-6 h-6 mx-auto mb-2"
                      style={{ color: 'var(--status-healthy)' }}
                    />
                    <p
                      className="text-sm font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Everything looks healthy
                    </p>
                    <p
                      className="text-xs mt-1 leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      All checked sensors stayed within their normal operating ranges on this drive.
                    </p>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {activeAnalysis.anomalies.map((anm) => {
                  const isFocused = activeAnnotationId === anm.id;
                  const isCritical = anm.severity === 'critical';
                  return (
                    <button
                      key={anm.id}
                      type="button"
                      onClick={() => handleInspectSensor(anm.sensor, anm.id)}
                      className="w-full text-left p-3.5 rounded-lg transition-colors cursor-pointer"
                      style={{
                        backgroundColor: isFocused
                          ? 'var(--annotation-bg-active)'
                          : 'var(--bg-elevated)',
                        color: isFocused
                          ? 'var(--annotation-text-active)'
                          : 'var(--text-primary)',
                        border: isFocused
                          ? '1px solid var(--annotation-stroke-active)'
                          : '1px solid var(--border)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          {isCritical ? (
                            <AlertOctagon
                              className="w-4 h-4 mt-0.5 shrink-0"
                              style={{
                                color: isFocused
                                  ? 'var(--annotation-text-active)'
                                  : 'var(--status-critical)',
                              }}
                            />
                          ) : (
                            <AlertTriangle
                              className="w-4 h-4 mt-0.5 shrink-0"
                              style={{
                                color: isFocused
                                  ? 'var(--annotation-text-active)'
                                  : 'var(--status-warning)',
                              }}
                            />
                          )}
                          <p className="text-sm font-semibold leading-snug">
                            {anm.plainTitle}
                          </p>
                        </div>
                        <span
                          className="text-[11px] font-semibold shrink-0 whitespace-nowrap"
                          style={{
                            color: isFocused
                              ? 'var(--annotation-text-active)'
                              : isCritical
                              ? 'var(--status-critical)'
                              : 'var(--status-warning)',
                          }}
                        >
                          {isCritical ? 'Critical' : 'Attention'}
                        </span>
                      </div>
                      <p
                        className="text-xs mt-1.5 font-mono tabular-nums"
                        style={{
                          color: isFocused
                            ? 'var(--annotation-text-active)'
                            : 'var(--text-secondary)',
                          opacity: isFocused ? 0.85 : 1,
                        }}
                      >
                        {anm.sensorLabel} · {anm.observedReading} · {anm.timestampRange}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Analysis History */}
        <section
          aria-labelledby="analysis-history-heading"
          className="lg:col-span-4 surface-card p-5"
        >
          <div className="flex items-center gap-2 mb-4">
            <History className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
            <h3
              id="analysis-history-heading"
              className="font-display text-base font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Past drives
            </h3>
          </div>
          <div className="space-y-2.5">
            {analysisHistory.slice(0, 5).map((entry) => {
              const isCurrent = entry.id === activeAnalysis.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => loadAnalysisFromHistory(entry.id)}
                  className="w-full text-left p-3 rounded-lg transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isCurrent
                      ? 'var(--accent-soft)'
                      : 'var(--bg-elevated)',
                    border: isCurrent
                      ? '1px solid var(--border-strong)'
                      : '1px solid var(--border)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-semibold truncate"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {entry.sourceFile}
                    </span>
                    <span
                      className="text-[11px] font-mono tabular-nums shrink-0"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {entry.anomaliesCount} finding{entry.anomaliesCount === 1 ? '' : 's'}
                    </span>
                  </div>
                  <p
                    className="text-[11px] font-mono tabular-nums mt-1"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {entry.date} · {entry.parametersAnalysed} sensors
                    {entry.isDemoData ? ' · Sample' : ''}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Latest Diagnostic Activity */}
        <section
          aria-labelledby="activity-feed-heading"
          className="lg:col-span-3 surface-card p-5"
        >
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
            <h3
              id="activity-feed-heading"
              className="font-display text-base font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Recent activity
            </h3>
          </div>
          <ol className="space-y-4">
            {diagnosticActivity.slice(0, 5).map((act) => (
              <li
                key={act.id}
                className="pb-3 last:pb-0 last:border-b-0"
                style={{ borderBottom: '1px solid var(--border)' }}
              >
                <p
                  className="text-[11px] font-mono tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {act.timestamp}
                </p>
                <p
                  className="text-xs font-semibold mt-0.5"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {act.title}
                </p>
                <p
                  className="text-xs mt-1 leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {act.detail}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
