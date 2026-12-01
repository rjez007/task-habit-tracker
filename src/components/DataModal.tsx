import { useRef, useState } from 'react';
import { Download, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import type { AppData } from '../types';
import { exportDataAsJson, validateAndNormalizeAppData } from '../utils/storage';

interface DataModalProps {
  data: AppData;
  onImportReplace: (nextData: AppData) => void;
  onImportMerge: (incoming: AppData) => void;
  onResetDemo: () => void;
  onClearAll: () => void;
  onClose: () => void;
}

export function DataModal({
  data,
  onImportReplace,
  onImportMerge,
  onResetDemo,
  onClearAll,
  onClose,
}: DataModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [parsedImport, setParsedImport] = useState<AppData | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setParsedImport(null);

    try {
      const text = await file.text();
      const raw = JSON.parse(text);
      const validated = validateAndNormalizeAppData(raw);
      setParsedImport(validated);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Could not parse JSON backup file.',
      );
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="data-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <div className="modal-header">
          <h2 id="data-modal-title" className="modal-title">
            Backup &amp; Local Data
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={17} />
          </button>
        </div>

        <div className="form-grid">
          <div className="data-box">
            <h3 className="data-box-title">Export Backup (JSON)</h3>
            <p className="data-box-desc">
              Your data lives privately in browser localStorage ({data.tasks.length} tasks,{' '}
              {data.habits.length} habits). Export a portable JSON snapshot anytime.
            </p>
            <div>
              <button
                id="export-json-btn"
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => exportDataAsJson(data)}
              >
                <Download size={14} />
                Download JSON Backup
              </button>
            </div>
          </div>

          <div className="data-box">
            <h3 className="data-box-title">Import Backup (JSON)</h3>
            <p className="data-box-desc">
              Restore from a previous Cadence backup file, or merge items into your current workspace.
            </p>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
              <button
                id="import-json-trigger"
                type="button"
                className="btn btn-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={14} />
                Choose JSON File
              </button>
            </div>

            {importError && <div className="import-error">{importError}</div>}

            {parsedImport && (
              <>
                <div className="import-preview">
                  Ready to import: {parsedImport.tasks.length} tasks and{' '}
                  {parsedImport.habits.length} habits.
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      onImportReplace(parsedImport);
                      onClose();
                    }}
                  >
                    Replace Current Data
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      onImportMerge(parsedImport);
                      onClose();
                    }}
                  >
                    Merge With Existing
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="data-box">
            <h3 className="data-box-title">Workspace Reset</h3>
            <p className="data-box-desc">
              Load fresh starter sample data or clear everything to begin with a blank slate.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  onResetDemo();
                  onClose();
                }}
              >
                <RotateCcw size={14} />
                Load Demo Data
              </button>

              {confirmClear ? (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    onClearAll();
                    onClose();
                  }}
                >
                  Confirm Clear All
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setConfirmClear(true)}
                >
                  <Trash2 size={14} />
                  Clear All Data
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
