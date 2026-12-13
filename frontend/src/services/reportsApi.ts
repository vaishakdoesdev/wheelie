import type { AnalysisResultPayload, DiagnosticAnomaly } from '../types/diagnostics';
import { API_CONFIG, apiRequest } from './apiClient';
import { INITIAL_DEMO_ANALYSIS } from '../data/mockData';

/**
 * Future endpoint: GET /api/dashboard/{vehicle_id}
 */
export async function fetchVehicleDashboard(
  vehicleId: string
): Promise<AnalysisResultPayload> {
  if (!API_CONFIG.useMockApi) {
    return apiRequest<AnalysisResultPayload>(
      `/api/dashboard/${encodeURIComponent(vehicleId)}`
    );
  }
  return { ...INITIAL_DEMO_ANALYSIS, vehicleId };
}

/**
 * Future endpoint: GET /api/suggestions/{vehicle_id}
 */
export async function fetchVehicleSuggestions(
  vehicleId: string
): Promise<DiagnosticAnomaly[]> {
  if (!API_CONFIG.useMockApi) {
    return apiRequest<DiagnosticAnomaly[]>(
      `/api/suggestions/${encodeURIComponent(vehicleId)}`
    );
  }
  return INITIAL_DEMO_ANALYSIS.anomalies;
}
