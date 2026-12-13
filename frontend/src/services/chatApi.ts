import type { AnalysisResultPayload, ChatMessage } from '../types/diagnostics';
import { API_CONFIG, apiRequest } from './apiClient';
import { buildDemoChatResponse } from '../data/mockData';

export interface SendChatMessageRequest {
  vehicleId: string;
  analysisId: string;
  message: string;
  manualAttached: boolean;
  includeSensorEvidence: boolean;
  citeManualReferences: boolean;
  activeAnalysis: AnalysisResultPayload;
}

/**
 * Future endpoint: POST /api/chat/message
 */
export async function sendChatMessage(
  request: SendChatMessageRequest
): Promise<ChatMessage> {
  if (!API_CONFIG.useMockApi) {
    return apiRequest<ChatMessage>('/api/chat/message', {
      method: 'POST',
      body: JSON.stringify({
        vehicle_id: request.vehicleId,
        analysis_id: request.analysisId,
        message: request.message,
      }),
    });
  }

  await new Promise((r) => setTimeout(r, 420));

  const reply = buildDemoChatResponse(
    request.message,
    request.activeAnalysis,
    request.manualAttached,
    {
      includeEvidence: request.includeSensorEvidence,
      citeManual: request.citeManualReferences,
    }
  );

  return {
    id: `msg-${Date.now()}`,
    role: 'assistant',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    ...reply,
  };
}
