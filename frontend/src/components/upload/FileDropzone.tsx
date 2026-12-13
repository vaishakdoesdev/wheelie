import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { UploadedFileState } from '../../types/diagnostics';
import { formatFileSize } from '../../utils/units';

interface FileDropzoneProps {
  id: string;
  title: string;
  subtitle: string;
  acceptedFormatLabel: string;
  acceptAttr: string;
  requiredLabel: string;
  kind: 'csv' | 'pdf';
  uploadState: UploadedFileState;
  onSelectFile: (file: File) => void;
  onRemoveFile: () => void;
  onLoadSample: () => void;
  sampleLabel: string;
}

export function FileDropzone({
  id,
  title,
  subtitle,
  acceptedFormatLabel,
  acceptAttr,
  requiredLabel,
  kind,
  uploadState,
  onSelectFile,
  onRemoveFile,
  onLoadSample,
  sampleLabel,
}: FileDropzoneProps) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onSelectFile(file);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectFile(file);
    }
    e.target.value = '';
  };

  const Icon = kind === 'csv' ? FileSpreadsheet : FileText;

  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="rounded-xl p-6 flex flex-col justify-between theme-transition"
      style={{
        backgroundColor: 'var(--bg-surface)',
        boxShadow: 'var(--shadow-card)',
        border: dragging
          ? '1.5px solid var(--text-primary)'
          : uploadState.status === 'error'
          ? '1px solid var(--status-critical)'
          : uploadState.status === 'uploaded'
          ? '1px solid var(--status-healthy)'
          : '1px solid var(--border)',
      }}
    >
      <div>
        {/* Card Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border)',
              }}
            >
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <h3
                id={`${id}-heading`}
                className="font-display text-base font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                {title}
              </h3>
              <p
                className="text-xs mt-0.5"
                style={{ color: 'var(--text-muted)' }}
              >
                {requiredLabel} · Accepted: {acceptedFormatLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLoadSample}
            className="text-xs font-semibold px-2.5 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
            }}
          >
            {sampleLabel}
          </button>
        </div>

        <p
          className="text-sm mt-3 leading-relaxed"
          style={{ color: 'var(--text-secondary)' }}
        >
          {subtitle}
        </p>

        {/* Interactive Drop Area */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className="mt-5 rounded-lg p-5 transition-colors"
          style={{
            backgroundColor: dragging ? 'var(--accent-soft)' : 'var(--bg-elevated)',
            border: dragging
              ? '1.5px dashed var(--text-primary)'
              : '1.5px dashed var(--border-strong)',
          }}
        >
          <input
            ref={inputRef}
            id={id}
            type="file"
            accept={acceptAttr}
            onChange={handleInputChange}
            className="sr-only"
          />

          {uploadState.status === 'idle' && (
            <div className="text-center py-3">
              <Upload
                className="w-6 h-6 mx-auto mb-2.5"
                style={{ color: 'var(--text-muted)' }}
              />
              <p
                className="text-sm font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                Drag and drop your {acceptedFormatLabel} file here
              </p>
              <p
                className="text-xs mt-1"
                style={{ color: 'var(--text-muted)' }}
              >
                or select a file from your device
              </p>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                Browse files
              </button>
            </div>
          )}

          {uploadState.status === 'uploading' && (
            <div className="py-2 space-y-3" role="status" aria-live="polite">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span
                  className="font-medium truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Uploading {uploadState.name}
                </span>
                <span
                  className="font-mono tabular-nums text-xs shrink-0"
                  style={{ color: 'var(--accent-text)' }}
                >
                  {uploadState.progress}%
                </span>
              </div>
              <div
                className="w-full h-2 rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <div
                  className="h-full transition-all duration-150"
                  style={{
                    width: `${uploadState.progress}%`,
                    backgroundColor: 'var(--accent-solid)',
                  }}
                />
              </div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Validating file structure and reading {formatFileSize(uploadState.sizeBytes)}...
              </p>
            </div>
          )}

          {uploadState.status === 'uploaded' && (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <CheckCircle2
                    className="w-5 h-5 mt-0.5 shrink-0"
                    style={{ color: 'var(--status-healthy)' }}
                  />
                  <div className="min-w-0">
                    <p
                      className="text-sm font-semibold truncate"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {uploadState.name}
                    </p>
                    <p
                      className="text-xs font-mono tabular-nums mt-0.5"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {formatFileSize(uploadState.sizeBytes)} · Validated &amp; ready
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-strong)',
                  }}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Replace File
                </button>
                <button
                  type="button"
                  onClick={onRemoveFile}
                  aria-label={`Remove ${uploadState.name}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--status-critical-soft)',
                    color: 'var(--status-critical)',
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            </div>
          )}

          {uploadState.status === 'error' && (
            <div className="space-y-3" role="alert">
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="w-5 h-5 mt-0.5 shrink-0"
                  style={{ color: 'var(--status-critical)' }}
                />
                <div className="min-w-0">
                  <p
                    className="text-sm font-semibold"
                    style={{ color: 'var(--status-critical)' }}
                  >
                    Invalid file selected
                  </p>
                  <p
                    className="text-xs mt-1 leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {uploadState.errorMessage}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-strong)',
                  }}
                >
                  Choose Another File
                </button>
                <button
                  type="button"
                  onClick={onRemoveFile}
                  className="text-xs font-medium px-2.5 py-1.5 cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Clear
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
