import type { AnalysisResultPayload } from '../types/diagnostics';
import { API_CONFIG, apiRequest } from './apiClient';
import { evaluateTelemetryAnalysis, parseObdCsv } from '../utils/obdParser';
import { INITIAL_DEMO_ANALYSIS } from '../data/mockData';

export interface RunAnalysisRequest {
  vehicleId: string;
  obdFileName: string;
  csvText: string;
  manualAttached: boolean;
  isDemoData: boolean;
  simulateFailure?: boolean;
}

/**
 * Future endpoint: POST /api/analysis/run
 */
export async function runVehicleAnalysis(
  payload: RunAnalysisRequest
): Promise<AnalysisResultPayload> {
  if (!API_CONFIG.useMockApi) {
    return apiRequest<AnalysisResultPayload>('/api/analysis/run', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  await new Promise((r) => setTimeout(r, 550));

  if (payload.simulateFailure) {
    throw new Error(
      'Diagnostic engine could not complete telemetry parsing. Verify the CSV structure or try again.'
    );
  }

  const parsed = parseObdCsv(payload.csvText);
  if (parsed.parseError) {
    throw new Error(parsed.parseError);
  }

  return evaluateTelemetryAnalysis({
    id: `anl-${Date.now()}`,
    vehicleId: payload.vehicleId,
    sourceFileName: payload.obdFileName,
    points: parsed.points,
    manualAvailable: payload.manualAttached,
    isDemoData: payload.isDemoData,
  });
}

/**
 * Future endpoint: GET /api/analysis/{id}
 */
export async function fetchAnalysisById(id: string): Promise<AnalysisResultPayload> {
  if (!API_CONFIG.useMockApi) {
    return apiRequest<AnalysisResultPayload>(`/api/analysis/${encodeURIComponent(id)}`);
  }
  return { ...INITIAL_DEMO_ANALYSIS, id };
}
