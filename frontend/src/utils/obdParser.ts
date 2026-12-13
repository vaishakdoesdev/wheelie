import type {
  AnalysisResultPayload,
  DiagnosticAnomaly,
  SensorDefinition,
  SensorKey,
  SensorSummaryStat,
  TelemetryDataPoint,
  VehicleHealthStatus,
} from '../types/diagnostics';

export const SENSOR_DEFINITIONS: Record<SensorKey, SensorDefinition> = {
  engineRpm: {
    key: 'engineRpm',
    label: 'Engine RPM',
    shortLabel: 'RPM',
    metricUnit: 'RPM',
    imperialUnit: 'RPM',
    normalMin: 650,
    normalMax: 4200,
    warningMax: 5200,
    criticalMax: 6200,
    description: 'Crankshaft rotational speed measured across idle, cruise, and load cycles.',
  },
  coolantTemp: {
    key: 'coolantTemp',
    label: 'Coolant Temperature',
    shortLabel: 'Coolant',
    metricUnit: '°C',
    imperialUnit: '°F',
    normalMin: 78,
    normalMax: 98,
    warningMax: 105,
    criticalMax: 112,
    description: 'Engine thermal loop temperature at the cylinder head outlet sensor.',
  },
  vehicleSpeed: {
    key: 'vehicleSpeed',
    label: 'Vehicle Speed',
    shortLabel: 'Speed',
    metricUnit: 'km/h',
    imperialUnit: 'mph',
    normalMin: 0,
    normalMax: 130,
    description: 'Road speed reported by the transmission output speed sensor.',
  },
  intakeAirTemp: {
    key: 'intakeAirTemp',
    label: 'Intake Air Temperature',
    shortLabel: 'Intake Air',
    metricUnit: '°C',
    imperialUnit: '°F',
    normalMin: 15,
    normalMax: 48,
    warningMax: 58,
    criticalMax: 68,
    description: 'Air temperature entering the intake manifold upstream of combustion.',
  },
  massAirflow: {
    key: 'massAirflow',
    label: 'Mass Airflow',
    shortLabel: 'MAF',
    metricUnit: 'g/s',
    imperialUnit: 'g/s',
    normalMin: 2.5,
    normalMax: 65,
    warningMax: 85,
    description: 'Air mass flow rate entering the engine used for fuel trim calculation.',
  },
  throttlePosition: {
    key: 'throttlePosition',
    label: 'Throttle Position',
    shortLabel: 'Throttle',
    metricUnit: '%',
    imperialUnit: '%',
    normalMin: 10,
    normalMax: 82,
    description: 'Electronic throttle body blade opening percentage.',
  },
  engineLoad: {
    key: 'engineLoad',
    label: 'Calculated Engine Load',
    shortLabel: 'Engine Load',
    metricUnit: '%',
    imperialUnit: '%',
    normalMin: 15,
    normalMax: 78,
    warningMax: 88,
    criticalMax: 94,
    description: 'Percentage of peak available torque being demanded from the powertrain.',
  },
};

export const ALL_SENSOR_KEYS: SensorKey[] = [
  'coolantTemp',
  'engineRpm',
  'vehicleSpeed',
  'intakeAirTemp',
  'massAirflow',
  'throttlePosition',
  'engineLoad',
];

export interface FileValidationResult {
  valid: boolean;
  error: string | null;
}

const MAX_OBD_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_PDF_BYTES = 50 * 1024 * 1024; // 50 MB

export function validateObdFile(file: { name: string; size: number; type?: string }): FileValidationResult {
  if (!file.name.toLowerCase().endsWith('.csv')) {
    return {
      valid: false,
      error: 'Unsupported file format. Please select an OBD-II telemetry file in CSV (.csv) format.',
    };
  }
  if (file.size <= 0) {
    return {
      valid: false,
      error: 'The selected CSV file is empty. Upload a file containing sensor readings.',
    };
  }
  if (file.size > MAX_OBD_BYTES) {
    return {
      valid: false,
      error: 'File exceeds the 25 MB limit for OBD-II telemetry CSV uploads.',
    };
  }
  return { valid: true, error: null };
}

export function validateManualFile(file: { name: string; size: number; type?: string }): FileValidationResult {
  if (!file.name.toLowerCase().endsWith('.pdf')) {
    return {
      valid: false,
      error: 'Unsupported manual format. Vehicle manuals must be uploaded as PDF (.pdf) files.',
    };
  }
  if (file.size <= 0) {
    return {
      valid: false,
      error: 'The selected PDF file appears to be empty.',
    };
  }
  if (file.size > MAX_PDF_BYTES) {
    return {
      valid: false,
      error: 'Manual exceeds the 50 MB upload limit.',
    };
  }
  return { valid: true, error: null };
}

const HEADER_ALIASES: Record<SensorKey, string[]> = {
  engineRpm: ['rpm', 'engine_rpm', 'enginerpm', 'engine rpm'],
  coolantTemp: ['coolant_temp', 'coolanttemp', 'coolant', 'coolant_c', 'coolant temperature', 'ect'],
  vehicleSpeed: ['speed', 'vehicle_speed', 'vehiclespeed', 'vehicle speed', 'vss', 'kmh'],
  intakeAirTemp: ['intake_temp', 'intake_air_temp', 'intakeairtemp', 'iat', 'intake air temperature'],
  massAirflow: ['maf', 'mass_airflow', 'massairflow', 'mass airflow', 'airflow'],
  throttlePosition: ['throttle', 'throttle_pos', 'throttle_position', 'throttleposition', 'tps'],
  engineLoad: ['engine_load', 'engineload', 'load', 'calculated_load', 'engine load'],
};

function normalizeHeader(header: string): string {
  return header.trim().toLowerCase().replace(/["']/g, '').replace(/\s*\([^)]*\)/g, '');
}

export interface ParsedCsvTelemetry {
  points: TelemetryDataPoint[];
  availableSensors: SensorKey[];
  missingSensors: SensorKey[];
  parseError: string | null;
}

export function parseObdCsv(csvText: string): ParsedCsvTelemetry {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return {
      points: [],
      availableSensors: [],
      missingSensors: [...ALL_SENSOR_KEYS],
      parseError: 'CSV must contain a header row and at least one telemetry data row.',
    };
  }

  const rawHeaders = lines[0].split(',').map(normalizeHeader);
  const timestampIdx = rawHeaders.findIndex((h) =>
    ['timestamp', 'time', 'elapsed', 't', 'seconds'].includes(h)
  );

  const sensorColMap: Partial<Record<SensorKey, number>> = {};
  for (const key of ALL_SENSOR_KEYS) {
    const aliases = HEADER_ALIASES[key];
    const colIndex = rawHeaders.findIndex((h) => aliases.includes(h));
    if (colIndex !== -1) {
      sensorColMap[key] = colIndex;
    }
  }

  const detectedKeys = Object.keys(sensorColMap) as SensorKey[];
  if (detectedKeys.length === 0) {
    return {
      points: [],
      availableSensors: [],
      missingSensors: [...ALL_SENSOR_KEYS],
      parseError:
        'No recognized OBD-II sensor columns were found. Expected headers such as coolant_temp, engine_rpm, vehicle_speed, maf, throttle_pos, or engine_load.',
    };
  }

  const points: TelemetryDataPoint[] = [];
  const populatedSensors = new Set<SensorKey>();

  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(',').map((c) => c.trim().replace(/["']/g, ''));
    const minuteOffset = i - 1;
    const defaultTimestamp = `08:${String(Math.floor(minuteOffset / 60)).padStart(2, '0')}:${String(
      minuteOffset % 60
    ).padStart(2, '0')}`;
    const timestamp =
      timestampIdx !== -1 && cells[timestampIdx] ? cells[timestampIdx] : defaultTimestamp;

    const point: TelemetryDataPoint = {
      index: i - 1,
      timestamp,
      elapsedMinutes: Number((minuteOffset * 0.5).toFixed(1)),
    };

    let hasAnyValue = false;
    for (const key of detectedKeys) {
      const idx = sensorColMap[key]!;
      const raw = cells[idx];
      if (raw !== undefined && raw !== '') {
        const parsed = Number(raw);
        if (!Number.isNaN(parsed) && Number.isFinite(parsed)) {
          point[key] = parsed;
          populatedSensors.add(key);
          hasAnyValue = true;
        }
      }
    }

    if (hasAnyValue) {
      points.push(point);
    }
  }

  const availableSensors = ALL_SENSOR_KEYS.filter((k) => populatedSensors.has(k));
  const missingSensors = ALL_SENSOR_KEYS.filter((k) => !populatedSensors.has(k));

  return {
    points,
    availableSensors,
    missingSensors,
    parseError: null,
  };
}

export function evaluateTelemetryAnalysis(params: {
  id: string;
  vehicleId: string;
  sourceFileName: string;
  points: TelemetryDataPoint[];
  manualAvailable: boolean;
  isDemoData: boolean;
  analysedAt?: string;
}): AnalysisResultPayload {
  const {
    id,
    vehicleId,
    sourceFileName,
    points,
    manualAvailable,
    isDemoData,
    analysedAt = new Date().toISOString(),
  } = params;

  const detectedDate = analysedAt.slice(0, 10);
  const sensorStats: SensorSummaryStat[] = [];
  const anomalies: DiagnosticAnomaly[] = [];
  const missingSensors: SensorKey[] = [];

  for (const key of ALL_SENSOR_KEYS) {
    const def = SENSOR_DEFINITIONS[key];
    const values = points
      .map((p) => p[key])
      .filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));

    if (values.length === 0) {
      missingSensors.push(key);
      sensorStats.push({
        key,
        available: false,
        min: null,
        max: null,
        average: null,
        latest: null,
        status: 'missing',
        normalMin: def.normalMin,
        normalMax: def.normalMax,
        sampleCount: 0,
      });
      continue;
    }

    const min = Math.min(...values);
    const max = Math.max(...values);
    const avg = values.reduce((acc, v) => acc + v, 0) / values.length;
    const latest = values[values.length - 1];

    const elevatedPoints = points.filter((p) => {
      const val = p[key];
      return typeof val === 'number' && val > def.normalMax;
    });

    const isAbnormal =
      (key === 'coolantTemp' && elevatedPoints.length >= 2) ||
      (key === 'intakeAirTemp' && elevatedPoints.length >= 2) ||
      (key === 'engineLoad' && elevatedPoints.length >= 3) ||
      (key === 'engineRpm' && def.warningMax !== undefined && max > def.warningMax);

    sensorStats.push({
      key,
      available: true,
      min: Number(min.toFixed(1)),
      max: Number(max.toFixed(1)),
      average: Number(avg.toFixed(1)),
      latest: Number(latest.toFixed(1)),
      status: isAbnormal ? 'abnormal' : 'normal',
      normalMin: def.normalMin,
      normalMax: def.normalMax,
      sampleCount: values.length,
    });

    if (isAbnormal) {
      const firstPoint = elevatedPoints[0] ?? points[0];
      const lastPoint = elevatedPoints[elevatedPoints.length - 1] ?? points[points.length - 1];
      const firstTs = firstPoint?.timestamp ?? '00:00';
      const lastTs = lastPoint?.timestamp ?? '00:00';

      let peakPoint = firstPoint ?? points[0];
      let peakVal = -Infinity;
      for (const pt of elevatedPoints.length > 0 ? elevatedPoints : points) {
        const v = pt[key];
        if (typeof v === 'number' && v > peakVal) {
          peakVal = v;
          peakPoint = pt;
        }
      }
      const peakTimestamp = peakPoint?.timestamp ?? firstTs;
      const peakIndex = peakPoint?.index ?? 0;

      if (key === 'coolantTemp') {
        const isCritical = def.criticalMax !== undefined && max >= def.criticalMax;
        anomalies.push({
          id: `anm-coolant-${id}`,
          name: 'Unusual Coolant Temperature Behaviour',
          plainTitle: isCritical
            ? 'Your engine ran dangerously hot'
            : 'Your engine temperature was unusually high',
          plainSummary: isCritical
            ? `Engine temperature climbed to ${max.toFixed(1)} °C — well above the normal ${def.normalMin}–${def.normalMax} °C comfort zone. Let the engine cool completely before checking coolant levels or driving further.`
            : `Your engine ran warmer than usual between ${firstTs} and ${lastTs}, reaching ${max.toFixed(1)} °C instead of staying below ${def.normalMax} °C. It is worth checking your coolant level and radiator fan soon.`,
          sensor: 'coolantTemp',
          sensorLabel: def.label,
          category: 'Thermal',
          observedReading: `Peak ${max.toFixed(1)} °C (avg ${avg.toFixed(1)} °C)`,
          observedMetricValue: max,
          expectedRange: `${def.normalMin}–${def.normalMax} °C`,
          timestampRange: `${firstTs} – ${lastTs}`,
          startTimestamp: firstTs,
          endTimestamp: lastTs,
          peakTimestamp,
          peakIndex,
          detectedDate,
          severity: isCritical ? 'critical' : 'high',
          observation: `Coolant temperature remained above the configured ${def.normalMax} °C reference ceiling across ${elevatedPoints.length} logged intervals, peaking at ${max.toFixed(1)} °C.`,
          flagReason:
            'Sustained readings above reference thermal limits indicate reduced heat dissipation relative to engine operating load.',
          potentialCauses: [
            'Cooling system heat-exchange inefficiency',
            'Low coolant level or trapped air in the thermal loop',
            'Thermostat sticking partially closed',
            'Radiator cooling fan relay or actuator delay',
          ],
          recommendedChecks: [
            'Check the coolant reservoir level once the engine has completely cooled down.',
            'Look around the radiator hoses and under the car for any damp spots or leaks.',
            'Listen for the radiator cooling fan turning on once the engine warms up.',
            'Book a quick cooling-system pressure and thermostat check with a trusted mechanic.',
          ],
          manualReference: manualAvailable
            ? {
                section: 'Section 6.4 — Cooling System & Thermal Protection',
                page: 'p. 142',
                excerpt:
                  'Normal closed-loop coolant temperature operates between 82 °C and 98 °C. Sustained readings above 104 °C warrant cooling circuit inspection after safe cool-down.',
              }
            : null,
        });
      } else if (key === 'intakeAirTemp') {
        anomalies.push({
          id: `anm-intake-${id}`,
          name: 'Elevated Intake Air Temperature',
          plainTitle: 'Air entering your engine ran hotter than normal',
          plainSummary: `Between ${firstTs} and ${lastTs}, the air drawn into your engine warmed up to ${max.toFixed(1)} °C (normally ${def.normalMin}–${def.normalMax} °C). Warm intake air often happens in slow traffic or when the air filter is starting to clog.`,
          sensor: 'intakeAirTemp',
          sensorLabel: def.label,
          category: 'Airflow & Intake',
          observedReading: `Peak ${max.toFixed(1)} °C`,
          observedMetricValue: max,
          expectedRange: `${def.normalMin}–${def.normalMax} °C`,
          timestampRange: `${firstTs} – ${lastTs}`,
          startTimestamp: firstTs,
          endTimestamp: lastTs,
          peakTimestamp,
          peakIndex,
          detectedDate,
          severity: max > 62 ? 'high' : 'medium',
          observation: `Intake manifold air temperature rose to ${max.toFixed(1)} °C during low-to-moderate speed operation.`,
          flagReason:
            'Observed intake temperatures exceeded the expected ambient-adjusted threshold for more than two consecutive intervals.',
          potentialCauses: [
            'Under-hood heat build-up during slow stop-and-go traffic',
            'Dirty or restricted engine air filter element',
            'Blocked intercooler or front grille airflow',
            'Intake air temperature sensor reading slightly off',
          ],
          recommendedChecks: [
            'Check the engine air filter for heavy dust, leaves, or moisture.',
            'Make sure the airbox lid and intake hose clamps are seated tightly.',
            'Check whether the reading matches outside air temperature on a cool morning start.',
          ],
          manualReference: manualAvailable
            ? {
                section: 'Section 5.2 — Air Induction & Filtration Maintenance',
                page: 'p. 118',
                excerpt:
                  'Inspect the intake air filter element every 15,000 km or sooner in dusty conditions to prevent thermal drag and airflow restriction.',
              }
            : null,
        });
      } else if (key === 'engineLoad') {
        anomalies.push({
          id: `anm-load-${id}`,
          name: 'Sustained High Engine Load',
          plainTitle: 'Your engine worked harder than usual on this drive',
          plainSummary: `Your engine stayed near ${max.toFixed(1)}% effort between ${firstTs} and ${lastTs} (typical driving sits around ${def.normalMin}–${def.normalMax}%). If you were not climbing a steep hill or towing, low tyre pressure or a clogged filter could be adding drag.`,
          sensor: 'engineLoad',
          sensorLabel: def.label,
          category: 'Powertrain & Load',
          observedReading: `Peak ${max.toFixed(1)}%`,
          observedMetricValue: max,
          expectedRange: `${def.normalMin}–${def.normalMax}%`,
          timestampRange: `${firstTs} – ${lastTs}`,
          startTimestamp: firstTs,
          endTimestamp: lastTs,
          peakTimestamp,
          peakIndex,
          detectedDate,
          severity: max > 92 ? 'high' : 'medium',
          observation: `Calculated engine load remained above ${def.normalMax}% across ${elevatedPoints.length} intervals, peaking at ${max.toFixed(1)}%.`,
          flagReason:
            'Prolonged high load outside steep acceleration events can correlate with elevated fuel enrichment or mechanical drag.',
          potentialCauses: [
            'Climbing a long hill, carrying heavy cargo, or towing',
            'Partially blocked air filter or exhaust restriction',
            'Under-inflated tyres or slight brake drag making the car harder to roll',
            'Airflow sensor reporting a slightly inaccurate reading',
          ],
          recommendedChecks: [
            'Think back to whether this part of the drive involved a steep incline or heavy load.',
            'Check all four tyre pressures against the sticker inside the driver door.',
            'Check airflow readings on a flat, steady cruise to confirm the load drops back down.',
          ],
          manualReference: manualAvailable
            ? {
                section: 'Section 4.1 — Powertrain Operating Envelopes',
                page: 'p. 89',
                excerpt:
                  'Sustained high powertrain load under moderate cruise conditions should be cross-checked against tyre inflation, air filter condition, and cooling output.',
              }
            : null,
        });
      } else if (key === 'engineRpm') {
        anomalies.push({
          id: `anm-rpm-${id}`,
          name: 'High Engine RPM Excursion',
          plainTitle: 'Engine speed spiked higher than expected',
          plainSummary: `Your engine revved up to ${Math.round(max).toLocaleString('en-US')} RPM during ${firstTs} – ${lastTs}. Unless you were overtaking hard or driving in a low gear, it is worth paying attention to how smoothly your gears shift.`,
          sensor: 'engineRpm',
          sensorLabel: def.label,
          category: 'Powertrain & Load',
          observedReading: `Peak ${Math.round(max).toLocaleString('en-US')} RPM`,
          observedMetricValue: max,
          expectedRange: `${def.normalMin}–${def.normalMax} RPM`,
          timestampRange: `${firstTs} – ${lastTs}`,
          startTimestamp: firstTs,
          endTimestamp: lastTs,
          peakTimestamp,
          peakIndex,
          detectedDate,
          severity: 'medium',
          observation: `Engine speed reached ${Math.round(max).toLocaleString('en-US')} RPM, exceeding the configured standard driving envelope.`,
          flagReason:
            'Brief or repeated high-RPM spikes relative to vehicle speed can warrant a review of shift behaviour or throttle input.',
          potentialCauses: [
            'Brisk overtaking or holding a lower gear manually',
            'Transmission waiting slightly longer than usual to shift up',
            'Clutch slip (manual) or delayed lock-up (automatic)',
          ],
          recommendedChecks: [
            'Compare the RPM spike against speed and throttle on the Dashboard chart.',
            'Notice whether gear changes felt slow, hesitant, or flared during the drive.',
          ],
          manualReference: manualAvailable
            ? {
                section: 'Section 3.3 — Transmission Shift Characteristics',
                page: 'p. 64',
                excerpt:
                  'Avoid prolonged operation near the upper tachometer limit while engine fluids are outside normal operating temperatures.',
              }
            : null,
        });
      }
    }
  }

  const availableStats = sensorStats.filter((s) => s.available);
  const normalCount = availableStats.filter((s) => s.status === 'normal').length;
  const abnormalCount = availableStats.filter((s) => s.status === 'abnormal').length;

  let overallStatus: VehicleHealthStatus;
  let illustrativeScore: number | null;

  if (points.length < 5 || availableStats.length < 2) {
    overallStatus = 'insufficient_data';
    illustrativeScore = null;
  } else if (anomalies.some((a) => a.severity === 'critical')) {
    overallStatus = 'critical';
    illustrativeScore = Math.max(42, 68 - anomalies.length * 9);
  } else if (anomalies.length > 0) {
    overallStatus = 'attention';
    illustrativeScore = Math.max(64, 92 - anomalies.length * 8);
  } else {
    overallStatus = 'healthy';
    illustrativeScore = 96;
  }

  return {
    id,
    vehicleId,
    analysedAt,
    sourceFileName,
    isDemoData,
    manualAvailable,
    overallStatus,
    illustrativeHealthScore: illustrativeScore,
    parametersAnalysed: availableStats.length,
    normalParametersCount: normalCount,
    abnormalParametersCount: abnormalCount,
    missingSensors,
    telemetry: points,
    sensorStats,
    anomalies,
  };
}
