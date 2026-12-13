import { API_CONFIG, apiRequest } from './apiClient';
import { validateManualFile, validateObdFile } from '../utils/obdParser';

export interface UploadFileResponse {
  uploadId: string;
  fileName: string;
  sizeBytes: number;
  accepted: boolean;
}

/**
 * Future endpoint: POST /api/uploads/obd
 */
export async function uploadObdCsv(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadFileResponse> {
  const validation = validateObdFile(file);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Invalid OBD-II CSV file.');
  }

  if (!API_CONFIG.useMockApi) {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest<UploadFileResponse>('/api/uploads/obd', {
      method: 'POST',
      body: formData,
    });
  }

  // Simulated deterministic upload progress for frontend preview mode
  for (const step of [25, 60, 90, 100]) {
    await new Promise((r) => setTimeout(r, 70));
    onProgress?.(step);
  }

  return {
    uploadId: `obd-${Date.now()}`,
    fileName: file.name,
    sizeBytes: file.size,
    accepted: true,
  };
}

/**
 * Future endpoint: POST /api/uploads/manual
 */
export async function uploadVehicleManual(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadFileResponse> {
  const validation = validateManualFile(file);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Invalid vehicle manual PDF.');
  }

  if (!API_CONFIG.useMockApi) {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest<UploadFileResponse>('/api/uploads/manual', {
      method: 'POST',
      body: formData,
    });
  }

  for (const step of [30, 68, 100]) {
    await new Promise((r) => setTimeout(r, 80));
    onProgress?.(step);
  }

  return {
    uploadId: `man-${Date.now()}`,
    fileName: file.name,
    sizeBytes: file.size,
    accepted: true,
  };
}
