import React, { createContext, useContext, useState, useCallback } from 'react';
import type {
  AnalysisHistoryEntry,
  AnalysisLifecycleStatus,
  AnalysisResultPayload,
  ChatMessage,
  DiagnosticActivityItem,
  TrainingDataset,
  UploadedFileState,
  UserPreferences,
  VehicleProfile,
} from '../types/diagnostics';
import {
  buildSampleObdCsvString,
  CRITICAL_DEMO_ANALYSIS,
  DEFAULT_USER_PREFERENCES,
  HEALTHY_DEMO_ANALYSIS,
  INITIAL_ANALYSIS_HISTORY,
  INITIAL_DEMO_ANALYSIS,
  INITIAL_DIAGNOSTIC_ACTIVITY,
  INITIAL_TRAINING_DATASETS,
  INSUFFICIENT_DEMO_ANALYSIS,
  SAMPLE_VEHICLE,
} from '../data/mockData';
import { uploadObdCsv, uploadVehicleManual } from '../services/uploadsApi';
import { runVehicleAnalysis } from '../services/analysisApi';
import { sendChatMessage } from '../services/chatApi';
import {
  addTrainingDataset,
  deleteTrainingDataset,
  type CreateTrainingDatasetInput,
} from '../services/devDatasetsApi';

const PREFS_STORAGE_KEY = 'wheelie.preferences.v1';

function loadPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserPreferences>;
      return {
        ...DEFAULT_USER_PREFERENCES,
        ...parsed,
        chat: {
          ...DEFAULT_USER_PREFERENCES.chat,
          ...(parsed.chat ?? {}),
        },
      };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_USER_PREFERENCES;
}

const EMPTY_UPLOAD: UploadedFileState = {
  file: null,
  name: '',
  sizeBytes: 0,
  status: 'idle',
  progress: 0,
  errorMessage: null,
};

export type DemoScenarioId = 'attention' | 'healthy' | 'critical' | 'insufficient_data';

interface AppContextValue {
  vehicle: VehicleProfile;
  obdUpload: UploadedFileState;
  manualUpload: UploadedFileState;
  analysisStatus: AnalysisLifecycleStatus;
  analysisError: string | null;
  activeAnalysis: AnalysisResultPayload;
  analysisHistory: AnalysisHistoryEntry[];
  diagnosticActivity: DiagnosticActivityItem[];
  trainingDatasets: TrainingDataset[];
  chatMessages: ChatMessage[];
  chatLoading: boolean;
  preferences: UserPreferences;
  devPanelOpen: boolean;
  setDevPanelOpen: (open: boolean) => void;
  selectObdFile: (file: File) => Promise<void>;
  removeObdFile: () => void;
  loadSampleObdFile: () => Promise<void>;
  selectManualFile: (file: File) => Promise<void>;
  removeManualFile: () => void;
  loadSampleManualFile: () => Promise<void>;
  triggerAnalysis: (options?: { simulateFailure?: boolean }) => Promise<boolean>;
  applyDemoScenario: (scenario: DemoScenarioId) => void;
  loadAnalysisFromHistory: (historyId: string) => void;
  submitChatMessage: (text: string) => Promise<void>;
  resetChatConversation: () => void;
  createTrainingDataset: (input: CreateTrainingDatasetInput) => Promise<void>;
  removeTrainingDataset: (id: string) => Promise<void>;
  updatePreferences: (updater: (prev: UserPreferences) => UserPreferences) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [vehicle, setVehicle] = useState<VehicleProfile>(SAMPLE_VEHICLE);
  const [obdUpload, setObdUpload] = useState<UploadedFileState>(EMPTY_UPLOAD);
  const [manualUpload, setManualUpload] = useState<UploadedFileState>(EMPTY_UPLOAD);
  const [analysisStatus, setAnalysisStatus] = useState<AnalysisLifecycleStatus>('idle');
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [activeAnalysis, setActiveAnalysis] = useState<AnalysisResultPayload>(
    INITIAL_DEMO_ANALYSIS
  );
  const [analysisHistory, setAnalysisHistory] = useState<AnalysisHistoryEntry[]>(
    INITIAL_ANALYSIS_HISTORY
  );
  const [diagnosticActivity, setDiagnosticActivity] = useState<DiagnosticActivityItem[]>(
    INITIAL_DIAGNOSTIC_ACTIVITY
  );
  const [trainingDatasets, setTrainingDatasets] = useState<TrainingDataset[]>(
    INITIAL_TRAINING_DATASETS
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());
  const [devPanelOpen, setDevPanelOpen] = useState(false);

  const pushActivity = useCallback((item: Omit<DiagnosticActivityItem, 'id' | 'timestamp'>) => {
    const now = new Date();
    const stamp = `${now.toISOString().slice(0, 10)} · ${now.toTimeString().slice(0, 5)}`;
    setDiagnosticActivity((prev) => [
      { id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, timestamp: stamp, ...item },
      ...prev,
    ]);
  }, []);

  const selectObdFile = useCallback(
    async (file: File) => {
      setAnalysisError(null);
      setObdUpload({
        file,
        name: file.name,
        sizeBytes: file.size,
        status: 'uploading',
        progress: 12,
        errorMessage: null,
      });

      try {
        await uploadObdCsv(file, (pct) => {
          setObdUpload((prev) => ({ ...prev, progress: pct }));
        });
        const csvText = await file.text();
        setObdUpload({
          file,
          name: file.name,
          sizeBytes: file.size,
          status: 'uploaded',
          progress: 100,
          errorMessage: null,
          parsedCsvContent: csvText,
        });
        pushActivity({
          title: 'OBD-II telemetry CSV staged',
          detail: `${file.name} validated and ready for diagnostic evaluation.`,
          type: 'upload',
        });
      } catch (err) {
        setObdUpload({
          file: null,
          name: file.name,
          sizeBytes: file.size,
          status: 'error',
          progress: 0,
          errorMessage: err instanceof Error ? err.message : 'Unable to validate OBD-II file.',
        });
      }
    },
    [pushActivity]
  );

  const removeObdFile = useCallback(() => {
    setObdUpload(EMPTY_UPLOAD);
    setAnalysisError(null);
    if (analysisStatus !== 'idle') {
      setAnalysisStatus('idle');
    }
  }, [analysisStatus]);

  const loadSampleObdFile = useCallback(async () => {
    const csvString = buildSampleObdCsvString();
    const sampleFile = new File([csvString], 'aero_gth_commute_obd2_sample.csv', {
      type: 'text/csv',
    });
    await selectObdFile(sampleFile);
  }, [selectObdFile]);

  const selectManualFile = useCallback(
    async (file: File) => {
      setManualUpload({
        file,
        name: file.name,
        sizeBytes: file.size,
        status: 'uploading',
        progress: 15,
        errorMessage: null,
      });

      try {
        await uploadVehicleManual(file, (pct) => {
          setManualUpload((prev) => ({ ...prev, progress: pct }));
        });
        setManualUpload({
          file,
          name: file.name,
          sizeBytes: file.size,
          status: 'uploaded',
          progress: 100,
          errorMessage: null,
        });
        setVehicle((prev) => ({
          ...prev,
          manualAttached: true,
          manualFileName: file.name,
        }));
        pushActivity({
          title: 'Vehicle manual uploaded',
          detail: `${file.name} ready for manual-backed diagnostic citations.`,
          type: 'manual',
        });
      } catch (err) {
        setManualUpload({
          file: null,
          name: file.name,
          sizeBytes: file.size,
          status: 'error',
          progress: 0,
          errorMessage:
            err instanceof Error ? err.message : 'Unable to validate vehicle manual PDF.',
        });
      }
    },
    [pushActivity]
  );

  const removeManualFile = useCallback(() => {
    setManualUpload(EMPTY_UPLOAD);
    setVehicle((prev) => ({
      ...prev,
      manualAttached: false,
      manualFileName: null,
    }));
  }, []);

  const loadSampleManualFile = useCallback(async () => {
    const pdfBlob = new Blob(['%PDF-1.4\n% Wheelie Sample Vehicle Manual\n'], {
      type: 'application/pdf',
    });
    const samplePdf = new File([pdfBlob], 'Aero_GTH_2025_Owners_Manual.pdf', {
      type: 'application/pdf',
    });
    await selectManualFile(samplePdf);
  }, [selectManualFile]);

  const triggerAnalysis = useCallback(
    async (options?: { simulateFailure?: boolean }): Promise<boolean> => {
      if (obdUpload.status !== 'uploaded' || !obdUpload.parsedCsvContent) {
        setAnalysisError('Please upload a valid OBD-II CSV file before running vehicle analysis.');
        setAnalysisStatus('error');
        return false;
      }

      setAnalysisStatus('running');
      setAnalysisError(null);

      try {
        const hasManual = manualUpload.status === 'uploaded';
        const isSample = obdUpload.name === 'aero_gth_commute_obd2_sample.csv';
        const result = await runVehicleAnalysis({
          vehicleId: vehicle.id,
          obdFileName: obdUpload.name,
          csvText: obdUpload.parsedCsvContent,
          manualAttached: hasManual,
          isDemoData: isSample,
          simulateFailure: options?.simulateFailure,
        });

        setActiveAnalysis(result);
        setAnalysisStatus('success');
        setVehicle((prev) => ({
          ...prev,
          connectionStatus: isSample ? 'Demo Telemetry Loaded' : 'Connected · Telemetry Ready',
          lastAnalysisDate: result.analysedAt,
          manualAttached: hasManual,
          manualFileName: hasManual ? manualUpload.name : null,
        }));

        const nowLabel = `${result.analysedAt.slice(0, 10)} ${result.analysedAt.slice(11, 16)}`;
        setAnalysisHistory((prev) => [
          {
            id: result.id,
            date: nowLabel,
            sourceFile: result.sourceFileName,
            status: result.overallStatus,
            anomaliesCount: result.anomalies.length,
            parametersAnalysed: result.parametersAnalysed,
            illustrativeScore: result.illustrativeHealthScore,
            isDemoData: result.isDemoData,
          },
          ...prev,
        ]);

        pushActivity({
          title: 'Diagnostic analysis completed',
          detail: `${result.parametersAnalysed} parameters analysed from ${result.sourceFileName} · ${result.anomalies.length} observation(s) flagged.`,
          type: 'analysis',
        });

        return true;
      } catch (err) {
        setAnalysisStatus('error');
        setAnalysisError(
          err instanceof Error
            ? err.message
            : 'Analysis failed unexpectedly. Please check your file and try again.'
        );
        return false;
      }
    },
    [obdUpload, manualUpload, vehicle.id, pushActivity]
  );

  const applyDemoScenario = useCallback(
    (scenario: DemoScenarioId) => {
      const map: Record<DemoScenarioId, AnalysisResultPayload> = {
        attention: INITIAL_DEMO_ANALYSIS,
        healthy: HEALTHY_DEMO_ANALYSIS,
        critical: CRITICAL_DEMO_ANALYSIS,
        insufficient_data: INSUFFICIENT_DEMO_ANALYSIS,
      };
      const next = map[scenario];
      setActiveAnalysis(next);
      setVehicle((prev) => ({
        ...prev,
        lastAnalysisDate: next.analysedAt,
        manualAttached: next.manualAvailable,
        manualFileName: next.manualAvailable ? 'Aero_GTH_2025_Owners_Manual.pdf' : null,
      }));
    },
    []
  );

  const loadAnalysisFromHistory = useCallback((historyId: string) => {
    if (historyId === HEALTHY_DEMO_ANALYSIS.id) {
      setActiveAnalysis(HEALTHY_DEMO_ANALYSIS);
    } else if (historyId === INSUFFICIENT_DEMO_ANALYSIS.id || historyId === 'anl-20261128-short') {
      setActiveAnalysis(INSUFFICIENT_DEMO_ANALYSIS);
    } else if (historyId === CRITICAL_DEMO_ANALYSIS.id) {
      setActiveAnalysis(CRITICAL_DEMO_ANALYSIS);
    } else {
      setActiveAnalysis(INITIAL_DEMO_ANALYSIS);
    }
  }, []);

  const submitChatMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || chatLoading) return;

      const userMsg: ChatMessage = {
        id: `usr-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setChatMessages((prev) => [...prev, userMsg]);
      setChatLoading(true);

      try {
        const reply = await sendChatMessage({
          vehicleId: vehicle.id,
          analysisId: activeAnalysis.id,
          message: trimmed,
          manualAttached: activeAnalysis.manualAvailable,
          includeSensorEvidence: preferences.chat.includeSensorEvidence,
          citeManualReferences: preferences.chat.citeManualReferences,
          activeAnalysis,
        });
        setChatMessages((prev) => [...prev, reply]);
      } finally {
        setChatLoading(false);
      }
    },
    [chatLoading, vehicle.id, activeAnalysis, preferences.chat]
  );

  const resetChatConversation = useCallback(() => {
    setChatMessages([]);
  }, []);

  const createTrainingDataset = useCallback(async (input: CreateTrainingDatasetInput) => {
    const created = await addTrainingDataset(input);
    setTrainingDatasets((prev) => [created, ...prev]);
  }, []);

  const removeTrainingDataset = useCallback(async (id: string) => {
    await deleteTrainingDataset(id);
    setTrainingDatasets((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const updatePreferences = useCallback(
    (updater: (prev: UserPreferences) => UserPreferences) => {
      setPreferences((prev) => {
        const next = updater(prev);
        try {
          window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });
    },
    []
  );

  return (
    <AppContext.Provider
      value={{
        vehicle,
        obdUpload,
        manualUpload,
        analysisStatus,
        analysisError,
        activeAnalysis,
        analysisHistory,
        diagnosticActivity,
        trainingDatasets,
        chatMessages,
        chatLoading,
        preferences,
        devPanelOpen,
        setDevPanelOpen,
        selectObdFile,
        removeObdFile,
        loadSampleObdFile,
        selectManualFile,
        removeManualFile,
        loadSampleManualFile,
        triggerAnalysis,
        applyDemoScenario,
        loadAnalysisFromHistory,
        submitChatMessage,
        resetChatConversation,
        createTrainingDataset,
        removeTrainingDataset,
        updatePreferences,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
