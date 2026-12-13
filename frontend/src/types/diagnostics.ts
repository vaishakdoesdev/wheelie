export type ThemeId =
  | 'warm-editorial'
  | 'midnight-garage'
  | 'neon-circuit'
  | 'racing-red'
  | 'arctic-light';

export type UnitSystem = 'metric' | 'imperial';

export type SensorKey =
  | 'engineRpm'
  | 'coolantTemp'
  | 'vehicleSpeed'
  | 'intakeAirTemp'
  | 'massAirflow'
  | 'throttlePosition'
  | 'engineLoad';

export type VehicleHealthStatus =
  | 'healthy'
  | 'attention'
  | 'critical'
  | 'insufficient_data';

export type AnomalySeverity = 'low' | 'medium' | 'high' | 'critical';

export type AnomalyCategory =
  | 'Thermal'
  | 'Airflow & Intake'
  | 'Powertrain & Load'
  | 'Speed & Throttle';

export type UploadLifecycleStatus =
  | 'idle'
  | 'selected'
  | 'uploading'
  | 'uploaded'
  | 'error';

export type AnalysisLifecycleStatus =
  | 'idle'
  | 'running'
  | 'success'
  | 'error';

export interface VehicleProfile {
  id: string;
  name: string;
  make: string;
  model: string;
  year: number;
  engine: string;
  fuelType: string;
  vinMasked: string;
  odometerKm: number;
  connectionStatus: 'Connected · Telemetry Ready' | 'Demo Telemetry Loaded' | 'Awaiting OBD-II Log';
  lastAnalysisDate: string;
  manualAttached: boolean;
  manualFileName: string | null;
}

export interface SensorDefinition {
  key: SensorKey;
  label: string;
  shortLabel: string;
  metricUnit: string;
  imperialUnit: string;
  normalMin: number;
  normalMax: number;
  warningMax?: number;
  criticalMax?: number;
  description: string;
}

export interface TelemetryDataPoint {
  index: number;
  timestamp: string;
  elapsedMinutes: number;
  engineRpm?: number;
  coolantTemp?: number;
  vehicleSpeed?: number;
  intakeAirTemp?: number;
  massAirflow?: number;
  throttlePosition?: number;
  engineLoad?: number;
}

export interface SensorSummaryStat {
  key: SensorKey;
  available: boolean;
  min: number | null;
  max: number | null;
  average: number | null;
  latest: number | null;
  status: 'normal' | 'abnormal' | 'missing';
  normalMin: number;
  normalMax: number;
  sampleCount: number;
}

export interface DiagnosticAnomaly {
  id: string;
  name: string;
  plainTitle: string;
  plainSummary: string;
  sensor: SensorKey;
  sensorLabel: string;
  category: AnomalyCategory;
  observedReading: string;
  observedMetricValue: number;
  expectedRange: string;
  timestampRange: string;
  startTimestamp: string;
  endTimestamp: string;
  peakTimestamp: string;
  peakIndex: number;
  detectedDate: string;
  severity: AnomalySeverity;
  observation: string;
  flagReason: string;
  potentialCauses: string[];
  recommendedChecks: string[];
  manualReference: {
    section: string;
    page: string;
    excerpt: string;
  } | null;
}

export interface AnalysisHistoryEntry {
  id: string;
  date: string;
  sourceFile: string;
  status: VehicleHealthStatus;
  anomaliesCount: number;
  parametersAnalysed: number;
  illustrativeScore: number | null;
  isDemoData: boolean;
}

export interface DiagnosticActivityItem {
  id: string;
  timestamp: string;
  title: string;
  detail: string;
  type: 'upload' | 'analysis' | 'anomaly' | 'manual';
}

export interface AnalysisResultPayload {
  id: string;
  vehicleId: string;
  analysedAt: string;
  sourceFileName: string;
  isDemoData: boolean;
  manualAvailable: boolean;
  overallStatus: VehicleHealthStatus;
  illustrativeHealthScore: number | null;
  parametersAnalysed: number;
  normalParametersCount: number;
  abnormalParametersCount: number;
  missingSensors: SensorKey[];
  telemetry: TelemetryDataPoint[];
  sensorStats: SensorSummaryStat[];
  anomalies: DiagnosticAnomaly[];
}

export interface UploadedFileState {
  file: File | null;
  name: string;
  sizeBytes: number;
  status: UploadLifecycleStatus;
  progress: number;
  errorMessage: string | null;
  parsedCsvContent?: string;
}

export interface TrainingDataset {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  vehicleCategory: string;
  make: string;
  model: string;
  engineDetails: string;
  rowCount: number;
  uploadedAt: string;
  uploadedBy: string;
}

export interface ChatEvidenceItem {
  label: string;
  value: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  isDemoResponse?: boolean;
  evidence?: ChatEvidenceItem[];
  manualRef?: string | null;
}

export interface UserPreferences {
  units: UnitSystem;
  chat: {
    includeSensorEvidence: boolean;
    citeManualReferences: boolean;
    responseDetail: 'concise' | 'balanced' | 'detailed';
  };
}
