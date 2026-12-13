import type { TrainingDataset } from '../types/diagnostics';
import { API_CONFIG, apiRequest } from './apiClient';
import { validateObdFile } from '../utils/obdParser';

export interface CreateTrainingDatasetInput {
  file: File;
  vehicleCategory: string;
  make: string;
  model: string;
  engineDetails: string;
}

/**
 * Future endpoint: POST /api/dev/training-data
 * Note: Backend must enforce real RBAC/developer authorization headers before accepting requests.
 */
export async function addTrainingDataset(
  input: CreateTrainingDatasetInput
): Promise<TrainingDataset> {
  const validation = validateObdFile(input.file);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Benchmark dataset must be a valid CSV file.');
  }

  if (!API_CONFIG.useMockApi) {
    const formData = new FormData();
    formData.append('file', input.file);
    formData.append('vehicle_category', input.vehicleCategory);
    formData.append('make', input.make);
    formData.append('model', input.model);
    formData.append('engine_details', input.engineDetails);
    return apiRequest<TrainingDataset>('/api/dev/training-data', {
      method: 'POST',
      body: formData,
    });
  }

  const text = await input.file.text();
  const rowCount = Math.max(1, text.split(/\r?\n/).filter((l) => l.trim().length > 0).length - 1);

  await new Promise((r) => setTimeout(r, 250));

  return {
    id: `ds-${Date.now()}`,
    fileName: input.file.name,
    fileSizeBytes: input.file.size,
    vehicleCategory: input.vehicleCategory.trim(),
    make: input.make.trim(),
    model: input.model.trim(),
    engineDetails: input.engineDetails.trim(),
    rowCount,
    uploadedAt: new Date().toISOString().slice(0, 10),
    uploadedBy: 'Developer Panel (Local)',
  };
}

/**
 * Future endpoint: DELETE /api/dev/training-data/{id}
 * Note: Backend must enforce real RBAC/developer authorization before deletion.
 */
export async function deleteTrainingDataset(id: string): Promise<{ deletedId: string }> {
  if (!API_CONFIG.useMockApi) {
    return apiRequest<{ deletedId: string }>(
      `/api/dev/training-data/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
  }

  await new Promise((r) => setTimeout(r, 180));
  return { deletedId: id };
}
