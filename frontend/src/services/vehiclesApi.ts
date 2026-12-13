import type { VehicleProfile } from '../types/diagnostics';
import { API_CONFIG, apiRequest } from './apiClient';
import { SECONDARY_VEHICLES } from '../data/mockData';

/**
 * Future endpoint: GET /api/vehicles
 */
export async function fetchVehicles(): Promise<VehicleProfile[]> {
  if (!API_CONFIG.useMockApi) {
    return apiRequest<VehicleProfile[]>('/api/vehicles');
  }
  return SECONDARY_VEHICLES;
}
