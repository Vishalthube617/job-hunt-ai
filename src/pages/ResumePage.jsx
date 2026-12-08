import { useCallback, useEffect, useRef, useState } from 'react';
import { FileText, Upload, Trash2, RefreshCw } from 'lucide-react';
import Layout from '../components/Layout.jsx';
import { deleteResume, fetchResumeMetadata, uploadResume } from '../api/resume.js';
import { getApiErrorMessage } from '../api/client.js';
import { useToast } from '../hooks/useToast.js';

const MAX_BYTES = 5 * 1024 * 1024;

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function ResumePage() {
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  const loadMetadata = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchResumeMetadata();
      setResume(data.resume || null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load resume status.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  async function handleFileSelected(file) {
    if (!file) return;
    setError('');

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please select a PDF file (.pdf).');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Resume PDF must be 5 MB or smaller.');
      return;
    }

    setUploading(true);
    try {
      const data = await uploadResume(file);
      setResume(data.resume);
      showToast('Resume uploaded and indexed.', 'success');
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to upload resume.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteResume();
      setResume(null);
      setConfirmDelete(false);
      showToast('Resume removed.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete resume.'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Layout title="Resume">
      <div className="max-w-2xl space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-slate-900">Your Resume</h2>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            Upload a text-based PDF resume (up to 5 MB). JobPilot splits it into searchable excerpts and embeds them so tailored cover letters and interview questions stay grounded in your real experience.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={(e) => handleFileSelected(e.target.files?.[0])}
            className="hidden"
          />

          {error && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-6 h-24 rounded-lg border border-slate-200 bg-slate-50 animate-pulse" />
          ) : resume ? (
            <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50/70 p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 text-blue-600 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {resume.fileName}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>Uploaded {formatDate(resume.uploadedAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {resume.chunkCount} {resume.chunkCount === 1 ? 'chunk' : 'chunks'} indexed
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    <RefreshCw className={`w-4 h-4 ${uploading ? 'animate-spin' : ''}`} />
                    <span>{uploading ? 'Indexing...' : 'Replace PDF'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={uploading || deleting}
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-lg border border-dashed border-slate-300 bg-slate-50/50 p-8 text-center">
              <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 text-slate-600 flex items-center justify-center mx-auto mb-3">
                <Upload className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-slate-900">
                {uploading ? 'Parsing and indexing your resume...' : 'No resume uploaded yet'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                PDF format only, maximum 5 MB.
              </p>
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                <Upload className="w-4 h-4" />
                <span>{uploading ? 'Uploading...' : 'Upload PDF Resume'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-resume-title"
            className="w-full max-w-sm bg-white border border-slate-200 rounded-xl p-6 shadow-lg"
          >
            <h2 id="delete-resume-title" className="text-base font-semibold text-slate-900">
              Delete uploaded resume?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              This removes all stored resume chunks and embeddings for your account. Future AI generations will be generic until you upload a new PDF.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="px-4 py-2 text-sm font-medium text-white bg-rose-600 rounded-lg hover:bg-rose-700 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
