import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Code2,
  FileWarning,
  Loader2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HERO_VEHICLE_IMAGE } from '../data/mockData';
import { FileDropzone } from '../components/upload/FileDropzone';
import { ErrorState } from '../components/common/ErrorState';

export function Home() {
  const navigate = useNavigate();
  const {
    obdUpload,
    manualUpload,
    analysisStatus,
    analysisError,
    selectObdFile,
    removeObdFile,
    loadSampleObdFile,
    selectManualFile,
    removeManualFile,
    loadSampleManualFile,
    triggerAnalysis,
    setDevPanelOpen,
  } = useApp();

  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const canRunAnalysis =
    obdUpload.status === 'uploaded' && analysisStatus !== 'running';
  const manualMissingWarning =
    obdUpload.status === 'uploaded' && manualUpload.status !== 'uploaded';

  const handleRunAnalysis = async () => {
    const ok = await triggerAnalysis();
    if (ok) {
      navigate('/dashboard');
    }
  };

  return (
    <div className="space-y-8 pb-8">
      {/* Top-right DEVs ONLY button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setDevPanelOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          style={{
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-secondary)',
            border: '1px solid var(--border-strong)',
          }}
        >
          <Code2
            className="w-3.5 h-3.5"
            style={{ color: 'var(--text-primary)' }}
          />
          DEVs ONLY
        </button>
      </div>

      {/* Single Unified Editorial Hero (asymmetric split, clean in all 5 themes) */}
      <section
        aria-label="Wheelie introduction"
        className="surface-card overflow-hidden grid grid-cols-1 md:grid-cols-12"
      >
        <div className="md:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-4">
            <span
              className="inline-block px-2.5 py-1 rounded-md text-xs font-semibold"
              style={{
                backgroundColor: 'var(--accent-solid)',
                color: 'var(--accent-contrast)',
                border: '1px solid var(--border-strong)',
              }}
            >
              Plain-English vehicle diagnostics
            </span>
            <span
              className="hidden sm:block h-[1px] flex-1"
              style={{ backgroundColor: 'var(--border)' }}
              aria-hidden="true"
            />
          </div>

          <h1
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-[1.14] [text-wrap:balance]"
            style={{ color: 'var(--text-primary)' }}
          >
            Understand your vehicle beyond the dashboard.
          </h1>
          <p
            className="mt-3.5 text-base leading-relaxed max-w-xl"
            style={{ color: 'var(--text-secondary)' }}
          >
            Upload a drive log from your OBD-II scanner to spot unusual engine behaviour, inspect highlighted moments on an interactive chart, and get clear next steps without automotive jargon.
          </p>
        </div>

        <div
          className="md:col-span-5 relative min-h-[190px] sm:min-h-[240px]"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderLeft: '1px solid var(--border)',
          }}
        >
          {!heroImgFailed ? (
            <img
              src={HERO_VEHICLE_IMAGE}
              alt="Modern vehicle silhouette in an automotive diagnostics studio"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-6">
              <span
                className="font-display text-sm font-medium"
                style={{ color: 'var(--text-muted)' }}
              >
                Automotive diagnostics studio
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Diagnostic Upload Workflow */}
      <section
        id="diagnostic-upload"
        aria-label="Upload diagnostic files"
        className="space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
          <div>
            <h2
              className="font-display text-lg font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Start a diagnostic check
            </h2>
            <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Add your OBD-II trip log below, or load a sample drive to explore right away.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
            Processed locally in your browser
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <FileDropzone
            id="obd-csv-input"
            title="Upload OBD-II drive log"
            subtitle="Sensor readings from your trip used to plot charts and highlight unusual behaviour."
            acceptedFormatLabel="CSV (.csv)"
            acceptAttr=".csv,text/csv"
            requiredLabel="Required"
            kind="csv"
            uploadState={obdUpload}
            onSelectFile={selectObdFile}
            onRemoveFile={removeObdFile}
            onLoadSample={loadSampleObdFile}
            sampleLabel="Load sample CSV"
          />

          <FileDropzone
            id="manual-pdf-input"
            title="Upload vehicle manual"
            subtitle="Optional owner or service handbook used to attach model-specific page references."
            acceptedFormatLabel="PDF (.pdf)"
            acceptAttr=".pdf,application/pdf"
            requiredLabel="Optional"
            kind="pdf"
            uploadState={manualUpload}
            onSelectFile={selectManualFile}
            onRemoveFile={removeManualFile}
            onLoadSample={loadSampleManualFile}
            sampleLabel="Load sample PDF"
          />
        </div>

        {/* Manual-missing notice when OBD-II CSV is staged without a PDF manual */}
        {manualMissingWarning && (
          <div
            role="status"
            className="rounded-xl p-4 flex items-start gap-3 text-sm"
            style={{
              backgroundColor: 'var(--status-warning-soft)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <FileWarning
              className="w-5 h-5 mt-0.5 shrink-0"
              style={{ color: 'var(--status-warning)' }}
            />
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              <strong style={{ color: 'var(--text-primary)' }}>
                No vehicle manual attached:
              </strong>{' '}
              you can still run full sensor diagnostics right now, though model-specific manual citations will not be included.
            </p>
          </div>
        )}

        {analysisStatus === 'error' && analysisError && (
          <ErrorState
            title="Vehicle analysis could not complete"
            message={analysisError}
            actionLabel="Retry analysis"
            onRetry={handleRunAnalysis}
          />
        )}

        {/* Primary Analyse Vehicle CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {canRunAnalysis
              ? 'Your trip log is validated and ready for analysis.'
              : 'Upload or load a sample OBD-II CSV file to enable analysis.'}
          </p>
          <button
            type="button"
            disabled={!canRunAnalysis}
            onClick={handleRunAnalysis}
            className="inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-semibold rounded-lg transition-opacity hover:opacity-90 disabled:opacity-40 cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: 'var(--accent-solid)',
              color: 'var(--accent-contrast)',
              border: '1px solid var(--border-strong)',
            }}
          >
            {analysisStatus === 'running' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analysing vehicle...
              </>
            ) : (
              <>
                Analyse vehicle
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </section>
    </div>
  );
}
