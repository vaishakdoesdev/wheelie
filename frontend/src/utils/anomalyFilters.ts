import type {
  AnomalyCategory,
  AnomalySeverity,
  DiagnosticAnomaly,
  SensorKey,
  TelemetryDataPoint,
} from '../types/diagnostics';

export interface AnomalyFilterCriteria {
  severity: AnomalySeverity | 'all';
  sensor: SensorKey | 'all';
  category: AnomalyCategory | 'all';
  date: string | 'all';
}

export function filterAnomalies(
  anomalies: DiagnosticAnomaly[],
  criteria: AnomalyFilterCriteria
): DiagnosticAnomaly[] {
  return anomalies.filter((item) => {
    if (criteria.severity !== 'all' && item.severity !== criteria.severity) {
      return false;
    }
    if (criteria.sensor !== 'all' && item.sensor !== criteria.sensor) {
      return false;
    }
    if (criteria.category !== 'all' && item.category !== criteria.category) {
      return false;
    }
    if (criteria.date !== 'all' && item.detectedDate !== criteria.date) {
      return false;
    }
    return true;
  });
}

export type TimeRangePreset = 'all' | 'first-half' | 'second-half' | 'last-15' | 'peak-window';

export function sliceTelemetryByRange(
  points: TelemetryDataPoint[],
  range: TimeRangePreset
): TelemetryDataPoint[] {
  if (points.length === 0 || range === 'all') {
    return points;
  }
  const mid = Math.max(1, Math.floor(points.length / 2));
  switch (range) {
    case 'first-half':
      return points.slice(0, mid);
    case 'second-half':
      return points.slice(mid);
    case 'last-15':
      return points.slice(-Math.min(15, points.length));
    case 'peak-window': {
      // Focus around the highest coolant temp or middle section
      let peakIdx = Math.floor(points.length * 0.6);
      let maxVal = -Infinity;
      points.forEach((p, idx) => {
        if (typeof p.coolantTemp === 'number' && p.coolantTemp > maxVal) {
          maxVal = p.coolantTemp;
          peakIdx = idx;
        }
      });
      const start = Math.max(0, peakIdx - 8);
      const end = Math.min(points.length, peakIdx + 9);
      return points.slice(start, end);
    }
  }
}

export interface ChartAnnotationWindow {
  anomaly: DiagnosticAnomaly;
  x1: string;
  x2: string;
  peakX: string;
  peakY: number | null;
  isWithinSlice: boolean;
}

/**
 * Maps diagnostic anomalies for a given sensor onto the currently visible telemetry slice,
 * clamping [x1, x2] bounds to valid timestamps present in the chart domain.
 */
export function extractChartAnnotations(
  anomalies: DiagnosticAnomaly[],
  visiblePoints: TelemetryDataPoint[],
  sensor: SensorKey
): ChartAnnotationWindow[] {
  if (visiblePoints.length === 0) return [];

  const matching = anomalies.filter((a) => a.sensor === sensor);
  if (matching.length === 0) return [];

  const tsToPos = new Map<string, number>();
  visiblePoints.forEach((pt, idx) => tsToPos.set(pt.timestamp, idx));

  const firstVisible = visiblePoints[0];
  const lastVisible = visiblePoints[visiblePoints.length - 1];

  return matching.map((anomaly) => {
    const startPos = tsToPos.get(anomaly.startTimestamp);
    const endPos = tsToPos.get(anomaly.endTimestamp);

    // Check overlap by timestamp lexicographical order (HH:MM:SS) or index fallback
    const overlaps =
      startPos !== undefined ||
      endPos !== undefined ||
      (anomaly.startTimestamp <= lastVisible.timestamp &&
        anomaly.endTimestamp >= firstVisible.timestamp);

    if (!overlaps) {
      return {
        anomaly,
        x1: firstVisible.timestamp,
        x2: firstVisible.timestamp,
        peakX: anomaly.peakTimestamp,
        peakY: null,
        isWithinSlice: false,
      };
    }

    const clampedStartIdx = startPos ?? 0;
    const clampedEndIdx = endPos ?? visiblePoints.length - 1;
    const lo = Math.min(clampedStartIdx, clampedEndIdx);
    const hi = Math.max(clampedStartIdx, clampedEndIdx);

    // Ensure at least a visible 1-step span when single point matches
    const x1Idx = lo;
    const x2Idx = lo === hi && hi < visiblePoints.length - 1 ? hi + 1 : hi;

    // Locate peak point inside clamped slice
    let bestPoint = visiblePoints[lo];
    let bestVal = -Infinity;
    for (let i = lo; i <= hi; i++) {
      const val = visiblePoints[i]?.[sensor];
      if (typeof val === 'number' && val > bestVal) {
        bestVal = val;
        bestPoint = visiblePoints[i];
      }
    }

    return {
      anomaly,
      x1: visiblePoints[x1Idx].timestamp,
      x2: visiblePoints[x2Idx].timestamp,
      peakX: bestPoint.timestamp,
      peakY: bestVal === -Infinity ? null : bestVal,
      isWithinSlice: true,
    };
  });
}

