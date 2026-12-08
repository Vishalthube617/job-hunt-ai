import { useState } from 'react';
import { X } from 'lucide-react';
import { APPLICATION_STATUSES, createApplication } from '../api/applications.js';
import { getApiErrorMessage } from '../api/client.js';
import { useToast } from '../hooks/useToast.js';

export default function ApplicationModal({ isOpen, onClose, onCreated }) {
  const { showToast } = useToast();
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('Wishlist');
  const [appliedDate, setAppliedDate] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  function resetForm() {
    setCompany('');
    setRole('');
    setStatus('Wishlist');
    setAppliedDate('');
    setJobUrl('');
    setJobDescription('');
    setNotes('');
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!company.trim() || !role.trim()) {
      setError('Company and role are required.');
      return;
    }
    if (jobDescription.length > 8000) {
      setError('Job description must be 8,000 characters or fewer.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        company: company.trim(),
        role: role.trim(),
        status,
        appliedDate: appliedDate || null,
        jobUrl: jobUrl.trim(),
        jobDescription,
        notes,
      };
      const { application } = await createApplication(payload);
      showToast('Application added.', 'success');
      resetForm();
      onCreated(application);
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not create application.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-application-title"
        className="w-full max-w-xl bg-white rounded-xl border border-slate-200 shadow-lg max-h-[90vh] flex flex-col"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="new-application-title" className="text-lg font-semibold text-slate-900">
            New Application
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="modal-company" className="block text-sm font-medium text-slate-700 mb-1">
                Company
              </label>
              <input
                id="modal-company"
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Stripe"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="modal-role" className="block text-sm font-medium text-slate-700 mb-1">
                Role
              </label>
              <input
                id="modal-role"
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Backend Engineer"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="modal-status" className="block text-sm font-medium text-slate-700 mb-1">
                Status
              </label>
              <select
                id="modal-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:border-blue-600 focus:outline-none"
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="modal-appliedDate" className="block text-sm font-medium text-slate-700 mb-1">
                Applied Date
              </label>
              <input
                id="modal-appliedDate"
                type="date"
                value={appliedDate}
                onChange={(e) => setAppliedDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="modal-jobUrl" className="block text-sm font-medium text-slate-700 mb-1">
              Job Posting URL
            </label>
            <input
              id="modal-jobUrl"
              type="url"
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="modal-jobDescription" className="block text-sm font-medium text-slate-700">
                Job Description
              </label>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {jobDescription.length} / 8000
              </span>
            </div>
            <textarea
              id="modal-jobDescription"
              rows={4}
              maxLength={8000}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job description here to ground AI cover letters and interview prep..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="modal-notes" className="block text-sm font-medium text-slate-700 mb-1">
              Notes
            </label>
            <textarea
              id="modal-notes"
              rows={2}
              maxLength={5000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Referral contact, salary range, next steps..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {submitting ? 'Saving...' : 'Save Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
