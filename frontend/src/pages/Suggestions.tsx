import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Filter,
  HelpCircle,
  RotateCcw,
} from 'lucide-react';
import { useApp, type DemoScenarioId } from '../context/AppContext';
import type {
  AnomalyCategory,
  AnomalySeverity,
  SensorKey,
} from '../types/diagnostics';
import { filterAnomalies } from '../utils/anomalyFilters';
import { ALL_SENSOR_KEYS, SENSOR_DEFINITIONS } from '../utils/obdParser';
import { AnomalyCard } from '../components/suggestions/AnomalyCard';
import { HealthyStateView } from '../components/suggestions/HealthyStateView';
import { InsufficientDataView } from '../components/suggestions/InsufficientDataView';

const STATUS_BANNER_CONFIG = {
  healthy: {
    title: 'Healthy',
    subtitle: 'Everything checked on this drive stayed within normal operating limits.',
    icon: CheckCircle2,
    color: 'var(--status-healthy)',
    soft: 'var(--status-healthy-soft)',
  },
  attention: {
    title: 'Needs attention',
    subtitle: 'A few readings rose higher than usual. Start with the plain-English checks below.',
    icon: AlertTriangle,
    color: 'var(--status-warning)',
    soft: 'var(--status-warning-soft)',
  },
  critical: {
    title: 'Critical warning',
    subtitle: 'A serious spike was recorded. Inspect your vehicle promptly before taking long drives.',
    icon: AlertOctagon,
    color: 'var(--status-critical)',
    soft: 'var(--status-critical-soft)',
  },
  insufficient_data: {
    title: 'Not enough drive data yet',
    subtitle: 'Upload a slightly longer multi-sensor trip log so we can review your vehicle accurately.',
    icon: HelpCircle,
    color: 'var(--text-muted)',
    soft: 'var(--bg-elevated)',
  },
};

const SCENARIO_BUTTONS: { id: DemoScenarioId; label: string }[] = [
  { id: 'attention', label: 'Attention' },
  { id: 'healthy', label: 'Healthy' },
  { id: 'critical', label: 'Critical' },
  { id: 'insufficient_data', label: 'Short log' },
];

export function Suggestions() {
  const { activeAnalysis, preferences, applyDemoScenario } = useApp();

  const [severity, setSeverity] = useState<AnomalySeverity | 'all'>('all');
  const [sensor, setSensor] = useState<SensorKey | 'all'>('all');
  const [category, setCategory] = useState<AnomalyCategory | 'all'>('all');
  const [date, setDate] = useState<string | 'all'>('all');

  const availableDates = useMemo(() => {
    return Array.from(new Set(activeAnalysis.anomalies.map((a) => a.detectedDate)));
  }, [activeAnalysis.anomalies]);

  const filteredAnomalies = useMemo(
    () =>
      filterAnomalies(activeAnalysis.anomalies, {
        severity,
        sensor,
        category,
        date,
      }),
    [activeAnalysis.anomalies, severity, sensor, category, date]
  );

  const hasActiveFilter =
    severity !== 'all' || sensor !== 'all' || category !== 'all' || date !== 'all';

  const resetFilters = () => {
    setSeverity('all');
    setSensor('all');
    setCategory('all');
    setDate('all');
  };

  const banner = STATUS_BANNER_CONFIG[activeAnalysis.overallStatus];
  const BannerIcon = banner.icon;

  return (
    <div className="space-y-8 pb-8">
      {/* Page Header + Status Preview Switcher */}
      <div
        className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        <div>
          <p className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
            Plain-English findings · {activeAnalysis.sourceFileName}
          </p>
          <h1
            className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Diagnostic suggestions
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Clear explanations of what stood out on your trip and practical steps to check first.
          </p>
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg self-start"
          role="group"
          aria-label="Preview vehicle health status states"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border)',
          }}
        >
          {SCENARIO_BUTTONS.map((btn) => {
            const active =
              activeAnalysis.isDemoData &&
              activeAnalysis.overallStatus === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => {
                  resetFilters();
                  applyDemoScenario(btn.id);
                }}
                className="px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: active ? 'var(--accent-solid)' : 'transparent',
                  color: active ? 'var(--accent-contrast)' : 'var(--text-secondary)',
                }}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Overall Vehicle Status Banner */}
      <section
        aria-label="Overall vehicle status"
        className="rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{
          backgroundColor: banner.soft,
          border: `1px solid ${banner.color}`,
        }}
      >
        <div className="flex items-start gap-3.5">
          <BannerIcon
            className="w-6 h-6 mt-0.5 shrink-0"
            style={{ color: banner.color }}
          />
          <div>
            <h2
              className="font-display text-lg font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              Overall status: {banner.title}
            </h2>
            <p
              className="text-sm mt-0.5 leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              {banner.subtitle}
            </p>
          </div>
        </div>

        <div
          className="font-mono tabular-nums text-xs shrink-0 sm:text-right"
          style={{ color: 'var(--text-secondary)' }}
        >
          <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
            {activeAnalysis.anomalies.length} item{activeAnalysis.anomalies.length === 1 ? '' : 's'} to check
          </p>
          <p className="mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {activeAnalysis.parametersAnalysed} sensors reviewed
          </p>
        </div>
      </section>

      {/* Main Content Based on Overall Status */}
      {activeAnalysis.overallStatus === 'insufficient_data' ? (
        <InsufficientDataView analysis={activeAnalysis} />
      ) : activeAnalysis.anomalies.length === 0 ? (
        <HealthyStateView
          analysis={activeAnalysis}
          units={preferences.units}
        />
      ) : (
        <div className="space-y-6">
          {/* Filter Bar */}
          <section
            aria-label="Filter anomalies"
            className="surface-card p-4 sm:p-5 flex flex-wrap items-end gap-3"
          >
            <div className="flex items-center gap-1.5 mr-2 self-center">
              <Filter
                className="w-4 h-4"
                style={{ color: 'var(--text-muted)' }}
              />
              <span
                className="text-xs font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Filter
              </span>
            </div>

            <div className="flex-1 min-w-[140px]">
              <label
                htmlFor="filter-severity"
                className="block text-xs font-medium mb-1"
                style={{ color: 'var(--text-muted)' }}
              >
                Priority
              </label>
              <select
                id="filter-severity"
                value={severity}
                onChange={(e) =>
                  setSeverity(e.target.value as AnomalySeverity | 'all')
                }
                className="w-full px-3 py-1.5 text-xs rounded-lg"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                <option value="all">All priorities</option>
                <option value="critical">Critical warning</option>
                <option value="high">Needs attention</option>
                <option value="medium">Worth checking</option>
                <option value="low">For awareness</option>
              </select>
            </div>

            <div className="flex-1 min-w-[160px]">
              <label
                htmlFor="filter-sensor"
                className="block text-xs font-medium mb-1"
                style={{ color: 'var(--text-muted)' }}
              >
                Sensor
              </label>
              <select
                id="filter-sensor"
                value={sensor}
                onChange={(e) => setSensor(e.target.value as SensorKey | 'all')}
                className="w-full px-3 py-1.5 text-xs rounded-lg"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                <option value="all">All sensors</option>
                {ALL_SENSOR_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {SENSOR_DEFINITIONS[key].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 min-w-[155px]">
              <label
                htmlFor="filter-category"
                className="block text-xs font-medium mb-1"
                style={{ color: 'var(--text-muted)' }}
              >
                Category
              </label>
              <select
                id="filter-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as AnomalyCategory | 'all')
                }
                className="w-full px-3 py-1.5 text-xs rounded-lg"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                <option value="all">All categories</option>
                <option value="Thermal">Thermal</option>
                <option value="Airflow & Intake">Airflow &amp; Intake</option>
                <option value="Powertrain & Load">Powertrain &amp; Load</option>
                <option value="Speed & Throttle">Speed &amp; Throttle</option>
              </select>
            </div>

            <div className="flex-1 min-w-[140px]">
              <label
                htmlFor="filter-date"
                className="block text-xs font-medium mb-1"
                style={{ color: 'var(--text-muted)' }}
              >
                Date
              </label>
              <select
                id="filter-date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-lg"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                <option value="all">All dates</option>
                {availableDates.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </section>

          {/* Filtered Anomaly Cards */}
          {filteredAnomalies.length === 0 ? (
            <div className="surface-card p-10 text-center space-y-2">
              <p
                className="text-base font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                No findings match those filters
              </p>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Clear your filters to view all {activeAnalysis.anomalies.length} highlighted items.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-solid)',
                  color: 'var(--accent-contrast)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {filteredAnomalies.map((anomaly) => (
                <AnomalyCard
                  key={anomaly.id}
                  anomaly={anomaly}
                  units={preferences.units}
                  manualAvailable={activeAnalysis.manualAvailable}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
