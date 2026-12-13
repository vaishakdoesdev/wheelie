import type {
  AnalysisHistoryEntry,
  AnalysisResultPayload,
  ChatMessage,
  DiagnosticActivityItem,
  TelemetryDataPoint,
  TrainingDataset,
  UserPreferences,
  VehicleProfile,
} from '../types/diagnostics';
import { evaluateTelemetryAnalysis } from '../utils/obdParser';

export const APP_VERSION = '1.4.0-preview';
export const HERO_VEHICLE_IMAGE = '/src/assets/images/hero_ev_telemetry_1797085456694.jpg';

export const SAMPLE_VEHICLE: VehicleProfile = {
  id: 'veh-aero-gth-01',
  name: '2025 Aero GT-H Touring',
  make: 'Aero',
  model: 'GT-H Touring Hybrid',
  year: 2025,
  engine: '2.0L Turbocharged Inline-4 + 105 kW e-Drive',
  fuelType: 'Plug-in Hybrid (Petrol / Electric)',
  vinMasked: 'W1K•••89241',
  odometerKm: 28410,
  connectionStatus: 'Demo Telemetry Loaded',
  lastAnalysisDate: '2026-12-12T08:42:00.000Z',
  manualAttached: true,
  manualFileName: 'Aero_GTH_2025_Owners_Manual.pdf',
};

export const SECONDARY_VEHICLES: VehicleProfile[] = [
  SAMPLE_VEHICLE,
  {
    id: 'veh-porsche-macan-02',
    name: '2024 Vektor RS-4 Avant',
    make: 'Vektor',
    model: 'RS-4 Avant',
    year: 2024,
    engine: '2.9L Twin-Turbo V6',
    fuelType: 'Petrol (98 RON)',
    vinMasked: 'WAU•••44109',
    odometerKm: 19650,
    connectionStatus: 'Demo Telemetry Loaded',
    lastAnalysisDate: '2026-12-09T17:15:00.000Z',
    manualAttached: true,
    manualFileName: 'Vektor_RS4_Technical_Handbook.pdf',
  },
];

// Realistic 36-point OBD-II trip telemetry (~18 minutes) featuring a highway cruise
// followed by a thermal excursion in coolant & intake temperature during climb/traffic.
export const DEMO_ATTENTION_TELEMETRY: TelemetryDataPoint[] = [
  { index: 0, timestamp: '08:10:00', elapsedMinutes: 0.0, engineRpm: 820, coolantTemp: 72.4, vehicleSpeed: 0, intakeAirTemp: 23.0, massAirflow: 4.1, throttlePosition: 12.2, engineLoad: 19.5 },
  { index: 1, timestamp: '08:10:30', elapsedMinutes: 0.5, engineRpm: 1450, coolantTemp: 75.8, vehicleSpeed: 24, intakeAirTemp: 24.1, massAirflow: 11.4, throttlePosition: 22.0, engineLoad: 31.0 },
  { index: 2, timestamp: '08:11:00', elapsedMinutes: 1.0, engineRpm: 1980, coolantTemp: 79.5, vehicleSpeed: 46, intakeAirTemp: 25.0, massAirflow: 18.9, throttlePosition: 29.4, engineLoad: 39.2 },
  { index: 3, timestamp: '08:11:30', elapsedMinutes: 1.5, engineRpm: 2240, coolantTemp: 83.2, vehicleSpeed: 62, intakeAirTemp: 26.2, massAirflow: 24.5, throttlePosition: 33.8, engineLoad: 44.1 },
  { index: 4, timestamp: '08:12:00', elapsedMinutes: 2.0, engineRpm: 2410, coolantTemp: 86.0, vehicleSpeed: 74, intakeAirTemp: 27.5, massAirflow: 28.2, throttlePosition: 36.1, engineLoad: 48.0 },
  { index: 5, timestamp: '08:12:30', elapsedMinutes: 2.5, engineRpm: 2650, coolantTemp: 88.4, vehicleSpeed: 88, intakeAirTemp: 28.4, massAirflow: 33.6, throttlePosition: 41.5, engineLoad: 53.6 },
  { index: 6, timestamp: '08:13:00', elapsedMinutes: 3.0, engineRpm: 2520, coolantTemp: 89.8, vehicleSpeed: 96, intakeAirTemp: 29.1, massAirflow: 32.0, throttlePosition: 38.0, engineLoad: 50.2 },
  { index: 7, timestamp: '08:13:30', elapsedMinutes: 3.5, engineRpm: 2590, coolantTemp: 90.6, vehicleSpeed: 102, intakeAirTemp: 30.0, massAirflow: 34.8, throttlePosition: 40.2, engineLoad: 52.8 },
  { index: 8, timestamp: '08:14:00', elapsedMinutes: 4.0, engineRpm: 2780, coolantTemp: 91.5, vehicleSpeed: 108, intakeAirTemp: 31.2, massAirflow: 39.1, throttlePosition: 45.4, engineLoad: 58.1 },
  { index: 9, timestamp: '08:14:30', elapsedMinutes: 4.5, engineRpm: 3120, coolantTemp: 92.8, vehicleSpeed: 112, intakeAirTemp: 33.0, massAirflow: 47.4, throttlePosition: 54.0, engineLoad: 66.5 },
  { index: 10, timestamp: '08:15:00', elapsedMinutes: 5.0, engineRpm: 3480, coolantTemp: 94.6, vehicleSpeed: 115, intakeAirTemp: 35.6, massAirflow: 54.2, throttlePosition: 63.2, engineLoad: 74.8 },
  { index: 11, timestamp: '08:15:30', elapsedMinutes: 5.5, engineRpm: 3690, coolantTemp: 96.4, vehicleSpeed: 110, intakeAirTemp: 38.2, massAirflow: 58.6, throttlePosition: 68.5, engineLoad: 80.4 },
  { index: 12, timestamp: '08:16:00', elapsedMinutes: 6.0, engineRpm: 3820, coolantTemp: 98.9, vehicleSpeed: 104, intakeAirTemp: 41.5, massAirflow: 61.8, throttlePosition: 72.1, engineLoad: 84.2 },
  { index: 13, timestamp: '08:16:30', elapsedMinutes: 6.5, engineRpm: 3740, coolantTemp: 101.4, vehicleSpeed: 98, intakeAirTemp: 44.8, massAirflow: 59.4, throttlePosition: 70.4, engineLoad: 83.1 },
  { index: 14, timestamp: '08:17:00', elapsedMinutes: 7.0, engineRpm: 3560, coolantTemp: 103.6, vehicleSpeed: 92, intakeAirTemp: 47.6, massAirflow: 55.0, throttlePosition: 66.8, engineLoad: 79.8 },
  { index: 15, timestamp: '08:17:30', elapsedMinutes: 7.5, engineRpm: 3180, coolantTemp: 105.2, vehicleSpeed: 84, intakeAirTemp: 50.4, massAirflow: 46.2, throttlePosition: 55.2, engineLoad: 71.0 },
  { index: 16, timestamp: '08:18:00', elapsedMinutes: 8.0, engineRpm: 2680, coolantTemp: 106.8, vehicleSpeed: 64, intakeAirTemp: 52.8, massAirflow: 34.5, throttlePosition: 42.1, engineLoad: 58.6 },
  { index: 17, timestamp: '08:18:30', elapsedMinutes: 8.5, engineRpm: 1940, coolantTemp: 107.9, vehicleSpeed: 38, intakeAirTemp: 54.6, massAirflow: 21.8, throttlePosition: 28.4, engineLoad: 44.2 },
  { index: 18, timestamp: '08:19:00', elapsedMinutes: 9.0, engineRpm: 1120, coolantTemp: 108.4, vehicleSpeed: 14, intakeAirTemp: 56.1, massAirflow: 9.2, throttlePosition: 16.8, engineLoad: 29.0 },
  { index: 19, timestamp: '08:19:30', elapsedMinutes: 9.5, engineRpm: 880, coolantTemp: 107.6, vehicleSpeed: 4, intakeAirTemp: 55.4, massAirflow: 5.4, throttlePosition: 13.0, engineLoad: 23.4 },
  { index: 20, timestamp: '08:20:00', elapsedMinutes: 10.0, engineRpm: 1640, coolantTemp: 106.1, vehicleSpeed: 32, intakeAirTemp: 52.2, massAirflow: 16.5, throttlePosition: 25.6, engineLoad: 38.7 },
  { index: 21, timestamp: '08:20:30', elapsedMinutes: 10.5, engineRpm: 2350, coolantTemp: 104.0, vehicleSpeed: 66, intakeAirTemp: 47.9, massAirflow: 28.9, throttlePosition: 37.2, engineLoad: 49.5 },
  { index: 22, timestamp: '08:21:00', elapsedMinutes: 11.0, engineRpm: 2490, coolantTemp: 101.8, vehicleSpeed: 82, intakeAirTemp: 43.2, massAirflow: 31.4, throttlePosition: 38.6, engineLoad: 51.0 },
  { index: 23, timestamp: '08:21:30', elapsedMinutes: 11.5, engineRpm: 2420, coolantTemp: 99.4, vehicleSpeed: 86, intakeAirTemp: 39.8, massAirflow: 30.1, throttlePosition: 36.4, engineLoad: 48.2 },
  { index: 24, timestamp: '08:22:00', elapsedMinutes: 12.0, engineRpm: 2310, coolantTemp: 97.2, vehicleSpeed: 84, intakeAirTemp: 37.1, massAirflow: 27.6, throttlePosition: 34.0, engineLoad: 45.8 },
  { index: 25, timestamp: '08:22:30', elapsedMinutes: 12.5, engineRpm: 2180, coolantTemp: 95.6, vehicleSpeed: 76, intakeAirTemp: 35.4, massAirflow: 24.8, throttlePosition: 31.2, engineLoad: 42.1 },
  { index: 26, timestamp: '08:23:00', elapsedMinutes: 13.0, engineRpm: 1960, coolantTemp: 94.1, vehicleSpeed: 62, intakeAirTemp: 34.0, massAirflow: 20.3, throttlePosition: 27.5, engineLoad: 37.4 },
  { index: 27, timestamp: '08:23:30', elapsedMinutes: 13.5, engineRpm: 1620, coolantTemp: 93.0, vehicleSpeed: 44, intakeAirTemp: 33.1, massAirflow: 14.9, throttlePosition: 22.8, engineLoad: 31.6 },
  { index: 28, timestamp: '08:24:00', elapsedMinutes: 14.0, engineRpm: 1280, coolantTemp: 92.2, vehicleSpeed: 28, intakeAirTemp: 32.5, massAirflow: 10.2, throttlePosition: 18.0, engineLoad: 26.2 },
  { index: 29, timestamp: '08:24:30', elapsedMinutes: 14.5, engineRpm: 860, coolantTemp: 91.6, vehicleSpeed: 0, intakeAirTemp: 32.0, massAirflow: 4.5, throttlePosition: 12.4, engineLoad: 20.1 },
];

export const DEMO_HEALTHY_TELEMETRY: TelemetryDataPoint[] = DEMO_ATTENTION_TELEMETRY.map(
  (pt, idx) => ({
    ...pt,
    coolantTemp: Number((84 + Math.sin(idx * 0.3) * 4.5 + (idx > 6 ? 4 : 0)).toFixed(1)),
    intakeAirTemp: Number((26 + Math.sin(idx * 0.25) * 4.2 + (idx > 8 ? 3 : 0)).toFixed(1)),
    engineLoad: Math.min(68, Number((pt.engineLoad ?? 40) * 0.78)),
    engineRpm: Math.min(3100, pt.engineRpm ?? 1800),
  })
);

export const DEMO_CRITICAL_TELEMETRY: TelemetryDataPoint[] = DEMO_ATTENTION_TELEMETRY.map(
  (pt, idx) => ({
    ...pt,
    coolantTemp:
      idx >= 12 && idx <= 22
        ? Number(((pt.coolantTemp ?? 95) + 7.2).toFixed(1))
        : pt.coolantTemp,
    engineLoad:
      idx >= 10 && idx <= 16
        ? Number(Math.min(96.4, (pt.engineLoad ?? 60) + 11.5).toFixed(1))
        : pt.engineLoad,
  })
);

export const DEMO_INSUFFICIENT_TELEMETRY: TelemetryDataPoint[] = [
  { index: 0, timestamp: '08:10:00', elapsedMinutes: 0.0, engineRpm: 840 },
  { index: 1, timestamp: '08:10:30', elapsedMinutes: 0.5, engineRpm: 860 },
  { index: 2, timestamp: '08:11:00', elapsedMinutes: 1.0, engineRpm: 830 },
];

export const INITIAL_DEMO_ANALYSIS: AnalysisResultPayload = evaluateTelemetryAnalysis({
  id: 'anl-20261212-demo',
  vehicleId: SAMPLE_VEHICLE.id,
  sourceFileName: 'aero_gth_commute_obd2_sample.csv',
  points: DEMO_ATTENTION_TELEMETRY,
  manualAvailable: true,
  isDemoData: true,
  analysedAt: '2026-12-12T08:42:00.000Z',
});

export const HEALTHY_DEMO_ANALYSIS: AnalysisResultPayload = evaluateTelemetryAnalysis({
  id: 'anl-20261210-healthy',
  vehicleId: SAMPLE_VEHICLE.id,
  sourceFileName: 'aero_gth_highway_baseline.csv',
  points: DEMO_HEALTHY_TELEMETRY,
  manualAvailable: true,
  isDemoData: true,
  analysedAt: '2026-12-10T16:20:00.000Z',
});

export const CRITICAL_DEMO_ANALYSIS: AnalysisResultPayload = evaluateTelemetryAnalysis({
  id: 'anl-20261212-critical',
  vehicleId: SAMPLE_VEHICLE.id,
  sourceFileName: 'aero_gth_mountain_pass_stress.csv',
  points: DEMO_CRITICAL_TELEMETRY,
  manualAvailable: true,
  isDemoData: true,
  analysedAt: '2026-12-12T09:05:00.000Z',
});

export const INSUFFICIENT_DEMO_ANALYSIS: AnalysisResultPayload = evaluateTelemetryAnalysis({
  id: 'anl-20261211-short',
  vehicleId: SAMPLE_VEHICLE.id,
  sourceFileName: 'partial_idle_capture.csv',
  points: DEMO_INSUFFICIENT_TELEMETRY,
  manualAvailable: false,
  isDemoData: true,
  analysedAt: '2026-12-11T11:05:00.000Z',
});

export function buildSampleObdCsvString(): string {
  const header =
    'timestamp,engine_rpm,coolant_temp,vehicle_speed,intake_air_temp,mass_airflow,throttle_pos,engine_load';
  const rows = DEMO_ATTENTION_TELEMETRY.map((p) =>
    [
      p.timestamp,
      p.engineRpm,
      p.coolantTemp,
      p.vehicleSpeed,
      p.intakeAirTemp,
      p.massAirflow,
      p.throttlePosition,
      p.engineLoad,
    ].join(',')
  );
  return [header, ...rows].join('\n');
}

export const INITIAL_ANALYSIS_HISTORY: AnalysisHistoryEntry[] = [
  {
    id: 'anl-20261212-demo',
    date: '2026-12-12 08:42',
    sourceFile: 'aero_gth_commute_obd2_sample.csv',
    status: 'attention',
    anomaliesCount: INITIAL_DEMO_ANALYSIS.anomalies.length,
    parametersAnalysed: 7,
    illustrativeScore: INITIAL_DEMO_ANALYSIS.illustrativeHealthScore,
    isDemoData: true,
  },
  {
    id: 'anl-20261210-healthy',
    date: '2026-12-10 16:20',
    sourceFile: 'aero_gth_highway_baseline.csv',
    status: 'healthy',
    anomaliesCount: 0,
    parametersAnalysed: 7,
    illustrativeScore: 96,
    isDemoData: true,
  },
  {
    id: 'anl-20261205-city',
    date: '2026-12-05 19:12',
    sourceFile: 'city_stop_go_loop.csv',
    status: 'healthy',
    anomaliesCount: 0,
    parametersAnalysed: 6,
    illustrativeScore: 94,
    isDemoData: true,
  },
  {
    id: 'anl-20261128-short',
    date: '2026-11-28 07:50',
    sourceFile: 'cold_start_idle_brief.csv',
    status: 'insufficient_data',
    anomaliesCount: 0,
    parametersAnalysed: 1,
    illustrativeScore: null,
    isDemoData: true,
  },
];

export const INITIAL_DIAGNOSTIC_ACTIVITY: DiagnosticActivityItem[] = [
  {
    id: 'act-1',
    timestamp: '2026-12-12 · 08:42',
    title: 'Telemetry analysis completed',
    detail: `Analysed 7 sensor streams from aero_gth_commute_obd2_sample.csv (${INITIAL_DEMO_ANALYSIS.anomalies.length} observations flagged).`,
    type: 'analysis',
  },
  {
    id: 'act-2',
    timestamp: '2026-12-12 · 08:41',
    title: 'Manual indexed for reference',
    detail: 'Aero_GTH_2025_Owners_Manual.pdf linked for thermal and airflow lookup.',
    type: 'manual',
  },
  {
    id: 'act-3',
    timestamp: '2026-12-12 · 08:40',
    title: 'OBD-II CSV log ingested',
    detail: '30 sequential telemetry intervals validated without malformed timestamps.',
    type: 'upload',
  },
  {
    id: 'act-4',
    timestamp: '2026-12-10 · 16:20',
    title: 'Baseline run archived',
    detail: 'All 7 monitored parameters stayed within configured reference bounds.',
    type: 'analysis',
  },
];

export const INITIAL_TRAINING_DATASETS: TrainingDataset[] = [
  {
    id: 'ds-001',
    fileName: 'phev_thermal_baseline_2025.csv',
    fileSizeBytes: 1_842_300,
    vehicleCategory: 'Plug-in Hybrid Sedan',
    make: 'Aero',
    model: 'GT-H Touring',
    engineDetails: '2.0L Turbo I4 + 105 kW e-Drive',
    rowCount: 14820,
    uploadedAt: '2026-12-08',
    uploadedBy: 'Engineering Bench',
  },
  {
    id: 'ds-002',
    fileName: 'turbo_v6_intake_heatsoak_ref.csv',
    fileSizeBytes: 2_614_920,
    vehicleCategory: 'Performance Wagon',
    make: 'Vektor',
    model: 'RS-4 Avant',
    engineDetails: '2.9L Twin-Turbo V6',
    rowCount: 22450,
    uploadedAt: '2026-12-02',
    uploadedBy: 'Calibration Team',
  },
  {
    id: 'ds-003',
    fileName: 'compact_ev_inverter_cooling.csv',
    fileSizeBytes: 980_450,
    vehicleCategory: 'Battery Electric Crossover',
    make: 'Nordic',
    model: 'EX-40 Dual Motor',
    engineDetails: 'Dual PMSM · 300 kW',
    rowCount: 9120,
    uploadedAt: '2026-11-24',
    uploadedBy: 'Thermal Lab',
  },
];

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  units: 'metric',
  chat: {
    includeSensorEvidence: true,
    citeManualReferences: true,
    responseDetail: 'balanced',
  },
};

export function buildDemoChatResponse(
  prompt: string,
  analysis: AnalysisResultPayload,
  manualAttached: boolean,
  options: { includeEvidence: boolean; citeManual: boolean }
): Omit<ChatMessage, 'id' | 'role' | 'timestamp'> {
  const q = prompt.toLowerCase();
  const coolantAnomaly = analysis.anomalies.find((a) => a.sensor === 'coolantTemp');
  const intakeAnomaly = analysis.anomalies.find((a) => a.sensor === 'intakeAirTemp');
  const loadAnomaly = analysis.anomalies.find((a) => a.sensor === 'engineLoad');

  const manualNote = !manualAttached
    ? '\n\n*Note: No vehicle manual PDF is currently attached, so manual-specific section references are unavailable.*'
    : '';

  // 1. Coolant question
  if (q.includes('coolant') || q.includes('overheat') || q.includes('temperature')) {
    if (!coolantAnomaly) {
      return {
        isDemoResponse: true,
        content: `### Your engine temperature looked healthy\n\nIn **${analysis.sourceFileName}**, your engine temperature stayed comfortably inside the normal **78–98 °C** range with no spikes.\n\n- **What this means:** Your cooling system kept temperatures steady throughout this drive.\n- **Good habit:** Even when readings look clean, it is still worth glancing at the coolant bottle level once in a while when the engine is cold.${manualNote}`,
        evidence: options.includeEvidence
          ? [{ label: 'Coolant Status', value: 'Within 78–98 °C normal range' }]
          : [],
        manualRef: null,
      };
    }

    return {
      isDemoResponse: true,
      content: `### ${coolantAnomaly.plainTitle}\n\nBetween **${coolantAnomaly.timestampRange}** in **${analysis.sourceFileName}**, your engine temperature climbed above the usual **98 °C** ceiling and peaked at **${coolantAnomaly.observedReading}**.\n\n#### What could be causing it\n- Low coolant level or a small air pocket in the cooling system\n- A thermostat opening slightly late, slowing coolant flow to the radiator\n- The radiator fan kicking on later than expected in slow traffic\n- General heat build-up after climbing a hill or sitting in stop-and-go traffic\n\n#### Simple checks to start with\n- Wait until the engine is completely cool, then check the coolant tank level.\n- Look underneath the front of the car for any damp patches or dried coolant crust.\n- When the car warms up at idle, listen to confirm the front cooling fan switches on.${manualNote}`,
      evidence: options.includeEvidence
        ? [
            { label: 'Observed Peak', value: coolantAnomaly.observedReading },
            { label: 'Expected Band', value: coolantAnomaly.expectedRange },
            { label: 'Time Window', value: coolantAnomaly.timestampRange },
          ]
        : [],
      manualRef:
        manualAttached && options.citeManual && coolantAnomaly.manualReference
          ? `${coolantAnomaly.manualReference.section} (${coolantAnomaly.manualReference.page})`
          : null,
    };
  }

  // 2. Explain anomalies / concerned about
  if (q.includes('anomal') || q.includes('concern') || q.includes('flag') || q.includes('sensor') || q.includes('wrong')) {
    if (analysis.anomalies.length === 0) {
      return {
        isDemoResponse: true,
        content: `### Everything looked steady on this drive\n\nNothing unusual showed up across the **${analysis.parametersAnalysed} monitored readings** in **${analysis.sourceFileName}**.\n\n- **Overall status:** ${analysis.overallStatus === 'insufficient_data' ? 'Not enough trip data yet' : 'Healthy — all readings stayed in normal ranges'}\n- **Keep in mind:** Clean sensor logs confirm normal engine readings during this trip, though routine mechanical servicing still matters.${manualNote}`,
        evidence: options.includeEvidence
          ? [{ label: 'Sensors Checked', value: `${analysis.parametersAnalysed} channels` }]
          : [],
        manualRef: null,
      };
    }

    const bullets = analysis.anomalies
      .map(
        (a) =>
          `- **${a.plainTitle}** (${a.observedReading} vs normal ${a.expectedRange}, between ${a.timestampRange})`
      )
      .join('\n');

    return {
      isDemoResponse: true,
      content: `### What stood out in your drive\n\nWe spotted **${analysis.anomalies.length} moment${analysis.anomalies.length > 1 ? 's' : ''} worth checking** in **${analysis.sourceFileName}**:\n\n${bullets}\n\n#### Where to start\nFocus on **${analysis.anomalies[0].plainTitle.toLowerCase()}** first, since keeping temperatures and core engine effort comfortable protects long-term reliability.\n\n#### Helpful next steps\n- Open **Dashboard** and click the highlighted yellow regions on the chart to see exactly when each spike happened.\n- Open **Suggestions** for a simple step-by-step checklist before booking any workshop visit.${manualNote}`,
      evidence: options.includeEvidence
        ? analysis.anomalies.map((a) => ({
            label: a.sensorLabel,
            value: a.observedReading,
          }))
        : [],
      manualRef:
        manualAttached && options.citeManual && coolantAnomaly?.manualReference
          ? `${coolantAnomaly.manualReference.section} (${coolantAnomaly.manualReference.page})`
          : null,
    };
  }

  // 3. Engine RPM question
  if (q.includes('rpm') || q.includes('rev') || q.includes('idle')) {
    const rpmStat = analysis.sensorStats.find((s) => s.key === 'engineRpm');
    return {
      isDemoResponse: true,
      content: `### Making sense of engine speed (RPM)\n\nEngine speed rises naturally when you accelerate or climb a hill, so a higher number by itself is not always a problem. It only becomes noteworthy when revs climb without matching speed.\n\n#### Common everyday reasons\n- **Rough or bouncy idle:** Often caused by a dirty throttle body or small vacuum leak\n- **Revving high while cruising:** Can happen if a gear shift happens late or a clutch slips\n- **High revs under load:** Normal during brisk overtaking, uphill climbs, or towing\n\n#### What your log shows\n- **Recorded RPM:** ${
        rpmStat?.available
          ? `${rpmStat.min} – ${rpmStat.max} RPM (average ${rpmStat.average} RPM)`
          : 'Engine RPM was not included in this file'
      }\n- **Tip:** Switch the Dashboard chart to Engine RPM and compare it with your vehicle speed.${manualNote}`,
      evidence:
        options.includeEvidence && rpmStat?.available
          ? [
              { label: 'RPM Min / Max', value: `${rpmStat.min} – ${rpmStat.max} RPM` },
              { label: 'RPM Average', value: `${rpmStat.average} RPM` },
            ]
          : [],
      manualRef:
        manualAttached && options.citeManual
          ? 'Section 3.3 — Transmission Shift Characteristics (p. 64)'
          : null,
    };
  }

  // 4. Summarise vehicle condition
  if (q.includes('summari') || q.includes('condition') || q.includes('health') || q.includes('status') || q.includes('safe')) {
    const statusMap: Record<AnalysisResultPayload['overallStatus'], string> = {
      healthy: 'Healthy — everything stayed within normal operating ranges',
      attention: 'Needs attention — a few readings rose higher than usual',
      critical: 'Critical warning — check your vehicle promptly before long drives',
      insufficient_data: 'Not enough data yet — upload a slightly longer drive log',
    };

    return {
      isDemoResponse: true,
      content: `### Quick summary of your car's health\n\n- **Overall status:** ${statusMap[analysis.overallStatus]}\n- **Trip analysed:** ${analysis.sourceFileName}${analysis.isDemoData ? ' (sample drive)' : ''}\n- **Sensors checked:** ${analysis.parametersAnalysed} total (${analysis.normalParametersCount} normal, ${analysis.abnormalParametersCount} worth checking)\n${
        coolantAnomaly ? `- **Top finding:** ${coolantAnomaly.plainTitle} (${coolantAnomaly.observedReading})\n` : ''
      }${intakeAnomaly ? `- **Also noted:** ${intakeAnomaly.plainTitle} (${intakeAnomaly.observedReading})\n` : ''}${
        loadAnomaly ? `- **Driving effort:** ${loadAnomaly.plainTitle} (${loadAnomaly.observedReading})\n` : ''
      }\n#### Recommended next step\n${
        analysis.anomalies.length > 0
          ? 'Walk through the plain-English checklist in **Suggestions**, then record another 15-minute drive after checking your fluids and air filter.'
          : 'Everything looks reassuring. Keep up with your regular service schedule.'
      }${manualNote}`,
      evidence: options.includeEvidence
        ? [
            { label: 'Sensors Checked', value: `${analysis.parametersAnalysed} / 7` },
            { label: 'Items to Check', value: String(analysis.anomalies.length) },
          ]
        : [],
      manualRef:
        manualAttached && options.citeManual
          ? 'Section 1.2 — Scheduled Maintenance Intervals (p. 18)'
          : null,
    };
  }

  // Warm conversational fallback for any other question
  return {
    isDemoResponse: true,
    content: `### Here is how I can help with this drive\n\nI am currently running in **local preview mode** on your active trip (**${analysis.sourceFileName}**), so I can answer questions directly from your vehicle's recorded sensors.\n\n#### Topics I can walk through with you\n- **Engine temperature & cooling** — why temperatures rose and what to check first\n- **Anything flagged on this trip** — plain-English explanations of each highlighted moment\n- **Engine speed (RPM) & driving effort** — whether revs and load match normal driving\n- **Overall vehicle health summary** — whether your car looks good to drive or needs attention\n\nAsk me anything about your **engine temperature**, **flagged warnings**, **RPM**, or **overall car health**.${manualNote}`,
    evidence: options.includeEvidence
      ? [{ label: 'Active Trip', value: analysis.sourceFileName }]
      : [],
    manualRef: null,
  };
}
