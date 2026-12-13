import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractChartAnnotations,
  filterAnomalies,
  sliceTelemetryByRange,
} from './anomalyFilters';
import type { DiagnosticAnomaly, TelemetryDataPoint } from '../types/diagnostics';

const sampleAnomalies: DiagnosticAnomaly[] = [
  {
    id: '1',
    name: 'Coolant High',
    plainTitle: 'Your engine temperature was unusually high',
    plainSummary: 'Engine temperature rose above normal range.',
    sensor: 'coolantTemp',
    sensorLabel: 'Coolant Temperature',
    category: 'Thermal',
    observedReading: '108 °C',
    observedMetricValue: 108,
    expectedRange: '78–98 °C',
    timestampRange: '08:12:00 – 08:20:00',
    startTimestamp: '08:12:00',
    endTimestamp: '08:20:00',
    peakTimestamp: '08:18:00',
    peakIndex: 18,
    detectedDate: '2026-12-12',
    severity: 'high',
    observation: 'High temp',
    flagReason: 'Exceeded ceiling',
    potentialCauses: ['Low coolant'],
    recommendedChecks: ['Inspect reservoir'],
    manualReference: null,
  },
  {
    id: '2',
    name: 'Intake Warm',
    plainTitle: 'Air entering your engine ran hotter than normal',
    plainSummary: 'Intake air ran warmer than expected.',
    sensor: 'intakeAirTemp',
    sensorLabel: 'Intake Air Temperature',
    category: 'Airflow & Intake',
    observedReading: '54 °C',
    observedMetricValue: 54,
    expectedRange: '15–48 °C',
    timestampRange: '08:14:00 – 08:18:00',
    startTimestamp: '08:14:00',
    endTimestamp: '08:18:00',
    peakTimestamp: '08:16:00',
    peakIndex: 16,
    detectedDate: '2026-12-10',
    severity: 'medium',
    observation: 'Warm intake',
    flagReason: 'Heat soak',
    potentialCauses: ['Idle traffic'],
    recommendedChecks: ['Check filter'],
    manualReference: null,
  },
];

test('filterAnomalies filters by severity, sensor, category, and date', () => {
  assert.equal(
    filterAnomalies(sampleAnomalies, {
      severity: 'high',
      sensor: 'all',
      category: 'all',
      date: 'all',
    }).length,
    1
  );
  assert.equal(
    filterAnomalies(sampleAnomalies, {
      severity: 'all',
      sensor: 'intakeAirTemp',
      category: 'Airflow & Intake',
      date: '2026-12-10',
    })[0].id,
    '2'
  );
  assert.equal(
    filterAnomalies(sampleAnomalies, {
      severity: 'critical',
      sensor: 'all',
      category: 'all',
      date: 'all',
    }).length,
    0
  );
});

test('sliceTelemetryByRange slices points accurately for presets', () => {
  const points: TelemetryDataPoint[] = Array.from({ length: 30 }, (_, i) => ({
    index: i,
    timestamp: `08:${String(i).padStart(2, '0')}:00`,
    elapsedMinutes: i * 0.5,
    coolantTemp: i === 20 ? 110 : 88,
  }));

  assert.equal(sliceTelemetryByRange(points, 'all').length, 30);
  assert.equal(sliceTelemetryByRange(points, 'first-half').length, 15);
  assert.equal(sliceTelemetryByRange(points, 'second-half').length, 15);
  assert.equal(sliceTelemetryByRange(points, 'last-15').length, 15);
  const peakSlice = sliceTelemetryByRange(points, 'peak-window');
  assert.ok(peakSlice.some((p) => p.coolantTemp === 110));
});

test('extractChartAnnotations maps and clamps anomaly highlight windows to visible telemetry slice', () => {
  const points: TelemetryDataPoint[] = Array.from({ length: 25 }, (_, i) => ({
    index: i,
    timestamp: `08:${String(i).padStart(2, '0')}:00`,
    elapsedMinutes: i * 0.5,
    coolantTemp: i >= 12 && i <= 20 ? 102 + (i === 18 ? 6 : 0) : 88,
  }));

  const fullWindows = extractChartAnnotations(sampleAnomalies, points, 'coolantTemp');
  assert.equal(fullWindows.length, 1);
  assert.equal(fullWindows[0].isWithinSlice, true);
  assert.equal(fullWindows[0].x1, '08:12:00');
  assert.equal(fullWindows[0].x2, '08:20:00');
  assert.equal(fullWindows[0].peakX, '08:18:00');
  assert.equal(fullWindows[0].peakY, 108);

  const partialSlice = points.slice(0, 16); // ends at 08:15:00
  const clampedWindows = extractChartAnnotations(sampleAnomalies, partialSlice, 'coolantTemp');
  assert.equal(clampedWindows[0].isWithinSlice, true);
  assert.equal(clampedWindows[0].x1, '08:12:00');
  assert.equal(clampedWindows[0].x2, '08:15:00');

  const outsideSlice = points.slice(0, 10); // ends at 08:09:00
  const outsideWindows = extractChartAnnotations(sampleAnomalies, outsideSlice, 'coolantTemp');
  assert.equal(outsideWindows[0].isWithinSlice, false);
});
