import React, { useState } from 'react';
import { Database, FileSpreadsheet, ShieldAlert, Trash2, Upload, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { formatFileSize } from '../../utils/units';
import { validateObdFile } from '../../utils/obdParser';
import { ConfirmDialog } from '../common/ConfirmDialog';
import type { TrainingDataset } from '../../types/diagnostics';

const VEHICLE_CATEGORIES = [
  'Plug-in Hybrid Sedan',
  'Battery Electric Crossover',
  'Performance Wagon',
  'Compact Hatchback',
  'Commercial Light Van',
  'SUV / All-Wheel Drive',
];

export function DevControlsPanel() {
  const {
    devPanelOpen,
    setDevPanelOpen,
    trainingDatasets,
    createTrainingDataset,
    removeTrainingDataset,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'add' | 'delete'>('add');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [vehicleCategory, setVehicleCategory] = useState(VEHICLE_CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [engineDetails, setEngineDetails] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [selectedDeleteId, setSelectedDeleteId] = useState<string | null>(null);
  const [confirmDataset, setConfirmDataset] = useState<TrainingDataset | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError(null);
    setFormSuccess(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateObdFile(file);
    if (!validation.valid) {
      setSelectedFile(null);
      setFormError(validation.error);
      return;
    }
    setSelectedFile(file);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const resolvedCategory =
      vehicleCategory === 'custom' ? customCategory.trim() : vehicleCategory;

    if (!selectedFile) {
      setFormError('Select a benchmark/training CSV file first.');
      return;
    }
    if (!resolvedCategory || !make.trim() || !model.trim() || !engineDetails.trim()) {
      setFormError('Complete vehicle category, make, model, and engine details.');
      return;
    }

    setSubmitting(true);
    try {
      await createTrainingDataset({
        file: selectedFile,
        vehicleCategory: resolvedCategory,
        make,
        model,
        engineDetails,
      });
      setFormSuccess(`Added benchmark dataset "${selectedFile.name}" (${make.trim()} ${model.trim()}).`);
      setSelectedFile(null);
      setMake('');
      setModel('');
      setEngineDetails('');
      setCustomCategory('');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to register training dataset.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDataset) return;
    setDeleting(true);
    try {
      await removeTrainingDataset(confirmDataset.id);
      if (selectedDeleteId === confirmDataset.id) {
        setSelectedDeleteId(null);
      }
      setConfirmDataset(null);
    } finally {
      setDeleting(false);
    }
  };

  const datasetToDelete = trainingDatasets.find((d) => d.id === selectedDeleteId) ?? null;

  return (
    <>
      <AnimatePresence>
        {devPanelOpen && (
          <div
            className="fixed inset-0 z-40 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dev-panel-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setDevPanelOpen(false)}
              className="fixed inset-0 bg-black/50"
            />

            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-xl h-full flex flex-col shadow-2xl overflow-hidden"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderLeft: '1px solid var(--border-strong)',
              }}
            >
              {/* Header */}
              <div
                className="px-6 py-4 flex items-center justify-between shrink-0"
                style={{ borderBottom: '1px solid var(--border)' }}
              >
                <div className="flex items-center gap-2.5">
                  <Database
                    className="w-5 h-5"
                    style={{ color: 'var(--accent-text)' }}
                  />
                  <div>
                    <h2
                      id="dev-panel-title"
                      className="font-display text-base font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Developer Benchmark Controls
                    </h2>
                    <p
                      className="text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Training dataset management · Frontend preview layer
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDevPanelOpen(false)}
                  aria-label="Close developer controls panel"
                  className="p-2 rounded-lg cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Security / Backend Notice */}
              <div
                className="mx-6 mt-4 p-3.5 rounded-lg flex items-start gap-2.5 text-xs leading-relaxed"
                style={{
                  backgroundColor: 'var(--status-warning-soft)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-secondary)',
                }}
              >
                <ShieldAlert
                  className="w-4 h-4 shrink-0 mt-0.5"
                  style={{ color: 'var(--status-warning)' }}
                />
                <span>
                  UI visibility is not access control. When connected to FastAPI (
                  <code className="font-mono">POST /api/dev/training-data</code>,{' '}
                  <code className="font-mono">DELETE /api/dev/training-data/&#123;id&#125;</code>
                  ), server-side developer authorization checks must enforce permissions.
                </span>
              </div>

              {/* Segmented Tabs */}
              <div className="px-6 pt-4">
                <div
                  className="grid grid-cols-2 gap-1 p-1 rounded-lg"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setActiveTab('add')}
                    className="px-3 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    style={{
                      backgroundColor:
                        activeTab === 'add' ? 'var(--accent-solid)' : 'transparent',
                      color:
                        activeTab === 'add'
                          ? 'var(--accent-contrast)'
                          : 'var(--text-secondary)',
                    }}
                  >
                    Add Training Data
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('delete')}
                    className="px-3 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    style={{
                      backgroundColor:
                        activeTab === 'delete' ? 'var(--accent-solid)' : 'transparent',
                      color:
                        activeTab === 'delete'
                          ? 'var(--accent-contrast)'
                          : 'var(--text-secondary)',
                    }}
                  >
                    Delete Training Data ({trainingDatasets.length})
                  </button>
                </div>
              </div>

              {/* Panel Body */}
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
                {activeTab === 'add' ? (
                  <>
                    <form onSubmit={handleAddSubmit} className="space-y-4">
                      <div>
                        <label
                          htmlFor="dev-csv-upload"
                          className="block text-xs font-semibold mb-1.5"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Benchmark CSV File (.csv)
                        </label>
                        <div
                          className="rounded-lg p-4 flex items-center justify-between gap-3"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            border: '1px dashed var(--border-strong)',
                          }}
                        >
                          <div className="min-w-0">
                            {selectedFile ? (
                              <div className="flex items-center gap-2">
                                <FileSpreadsheet
                                  className="w-4 h-4 shrink-0"
                                  style={{ color: 'var(--accent-text)' }}
                                />
                                <span
                                  className="text-sm font-medium truncate"
                                  style={{ color: 'var(--text-primary)' }}
                                >
                                  {selectedFile.name}
                                </span>
                                <span
                                  className="text-xs font-mono shrink-0"
                                  style={{ color: 'var(--text-muted)' }}
                                >
                                  {formatFileSize(selectedFile.size)}
                                </span>
                              </div>
                            ) : (
                              <p
                                className="text-xs"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                Select a labelled OBD-II benchmark CSV to register.
                              </p>
                            )}
                          </div>
                          <label
                            htmlFor="dev-csv-upload"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer shrink-0 whitespace-nowrap"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              color: 'var(--text-primary)',
                              border: '1px solid var(--border)',
                            }}
                          >
                            <Upload className="w-3.5 h-3.5" />
                            Browse CSV
                            <input
                              id="dev-csv-upload"
                              type="file"
                              accept=".csv,text/csv"
                              onChange={handleFileChange}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="dev-vehicle-category"
                          className="block text-xs font-semibold mb-1.5"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Vehicle Category
                        </label>
                        <select
                          id="dev-vehicle-category"
                          value={vehicleCategory}
                          onChange={(e) => setVehicleCategory(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-lg"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            color: 'var(--text-primary)',
                            border: '1px solid var(--border-strong)',
                          }}
                        >
                          {VEHICLE_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                          <option value="custom">Custom category...</option>
                        </select>
                        {vehicleCategory === 'custom' && (
                          <input
                            type="text"
                            value={customCategory}
                            onChange={(e) => setCustomCategory(e.target.value)}
                            placeholder="Enter custom vehicle category"
                            className="mt-2 w-full px-3 py-2 text-sm rounded-lg"
                            style={{
                              backgroundColor: 'var(--bg-elevated)',
                              color: 'var(--text-primary)',
                              border: '1px solid var(--border-strong)',
                            }}
                          />
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="dev-make"
                            className="block text-xs font-semibold mb-1.5"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            Vehicle Make
                          </label>
                          <input
                            id="dev-make"
                            type="text"
                            value={make}
                            onChange={(e) => setMake(e.target.value)}
                            placeholder="e.g. Aero"
                            className="w-full px-3 py-2 text-sm rounded-lg"
                            style={{
                              backgroundColor: 'var(--bg-elevated)',
                              color: 'var(--text-primary)',
                              border: '1px solid var(--border-strong)',
                            }}
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="dev-model"
                            className="block text-xs font-semibold mb-1.5"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            Vehicle Model
                          </label>
                          <input
                            id="dev-model"
                            type="text"
                            value={model}
                            onChange={(e) => setModel(e.target.value)}
                            placeholder="e.g. GT-H Touring"
                            className="w-full px-3 py-2 text-sm rounded-lg"
                            style={{
                              backgroundColor: 'var(--bg-elevated)',
                              color: 'var(--text-primary)',
                              border: '1px solid var(--border-strong)',
                            }}
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="dev-engine"
                          className="block text-xs font-semibold mb-1.5"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Engine / Powertrain Details
                        </label>
                        <input
                          id="dev-engine"
                          type="text"
                          value={engineDetails}
                          onChange={(e) => setEngineDetails(e.target.value)}
                          placeholder="e.g. 2.0L Turbo I4 + 105 kW e-Drive"
                          className="w-full px-3 py-2 text-sm rounded-lg"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            color: 'var(--text-primary)',
                            border: '1px solid var(--border-strong)',
                          }}
                        />
                      </div>

                      {formError && (
                        <p
                          role="alert"
                          className="text-xs font-medium px-3 py-2 rounded-lg"
                          style={{
                            backgroundColor: 'var(--status-critical-soft)',
                            color: 'var(--status-critical)',
                          }}
                        >
                          {formError}
                        </p>
                      )}

                      {formSuccess && (
                        <p
                          role="status"
                          className="text-xs font-medium px-3 py-2 rounded-lg"
                          style={{
                            backgroundColor: 'var(--status-healthy-soft)',
                            color: 'var(--status-healthy)',
                          }}
                        >
                          {formSuccess}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full px-4 py-2.5 text-sm font-semibold rounded-lg transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--accent-solid)',
                          color: 'var(--accent-contrast)',
                        }}
                      >
                        {submitting ? 'Registering Dataset...' : 'Add Benchmark Dataset'}
                      </button>
                    </form>

                    {/* Uploaded Training Datasets List */}
                    <div>
                      <h3
                        className="text-xs font-semibold mb-3"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Registered Training Datasets ({trainingDatasets.length})
                      </h3>
                      <div className="space-y-2.5">
                        {trainingDatasets.map((ds) => (
                          <div
                            key={ds.id}
                            className="p-3.5 rounded-lg"
                            style={{
                              backgroundColor: 'var(--bg-elevated)',
                              border: '1px solid var(--border)',
                            }}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p
                                className="text-sm font-semibold truncate"
                                style={{ color: 'var(--text-primary)' }}
                              >
                                {ds.fileName}
                              </p>
                              <span
                                className="text-xs font-mono tabular-nums shrink-0"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                {formatFileSize(ds.fileSizeBytes)}
                              </span>
                            </div>
                            <p
                              className="text-xs mt-1"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {ds.make} {ds.model} · {ds.engineDetails}
                            </p>
                            <p
                              className="text-xs mt-1 font-mono tabular-nums"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {ds.vehicleCategory} · {ds.rowCount.toLocaleString('en-US')} rows · {ds.uploadedAt}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    <p
                      className="text-sm leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Select a benchmark training dataset below to remove it from the local catalog. A confirmation prompt is required before deletion.
                    </p>

                    {trainingDatasets.length === 0 ? (
                      <div
                        className="p-8 rounded-xl text-center"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        <p
                          className="text-sm font-medium"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          No training datasets registered
                        </p>
                        <p
                          className="text-xs mt-1"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Switch to Add Training Data to upload a benchmark CSV.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-2.5" role="radiogroup" aria-label="Select training dataset to delete">
                          {trainingDatasets.map((ds) => {
                            const selected = selectedDeleteId === ds.id;
                            return (
                              <button
                                key={ds.id}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                onClick={() => setSelectedDeleteId(ds.id)}
                                className="w-full text-left p-3.5 rounded-lg transition-colors cursor-pointer"
                                style={{
                                  backgroundColor: selected
                                    ? 'var(--status-critical-soft)'
                                    : 'var(--bg-elevated)',
                                  border: selected
                                    ? '1px solid var(--status-critical)'
                                    : '1px solid var(--border)',
                                }}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className="text-sm font-semibold truncate"
                                    style={{ color: 'var(--text-primary)' }}
                                  >
                                    {ds.fileName}
                                  </span>
                                  <span
                                    className="text-xs font-mono tabular-nums shrink-0"
                                    style={{ color: 'var(--text-muted)' }}
                                  >
                                    {ds.rowCount.toLocaleString('en-US')} rows
                                  </span>
                                </div>
                                <p
                                  className="text-xs mt-1"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  {ds.make} {ds.model} · {ds.vehicleCategory} · {ds.engineDetails}
                                </p>
                              </button>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          disabled={!datasetToDelete}
                          onClick={() => {
                            if (datasetToDelete) setConfirmDataset(datasetToDelete);
                          }}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-opacity disabled:opacity-40 cursor-pointer"
                          style={{
                            backgroundColor: 'var(--status-critical)',
                            color: '#ffffff',
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                          {datasetToDelete
                            ? `Delete "${datasetToDelete.fileName}"`
                            : 'Select a Dataset to Delete'}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(confirmDataset)}
        title="Delete training dataset?"
        description={
          confirmDataset
            ? `Are you sure you want to permanently remove "${confirmDataset.fileName}" (${confirmDataset.make} ${confirmDataset.model}) from the benchmark training set?`
            : ''
        }
        confirmLabel="Delete Dataset"
        destructive
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDataset(null)}
      />
    </>
  );
}
