import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  FileText,
  HelpCircle,
  Loader2,
  Trash2,
} from 'lucide-react';
import Layout from '../components/Layout.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  APPLICATION_STATUSES,
  deleteApplication,
  fetchApplicationById,
  generateCoverLetter,
  generateInterviewQuestions,
  updateApplication,
  updateApplicationStatus,
} from '../api/applications.js';
import { getApiErrorMessage } from '../api/client.js';
import { useToast } from '../hooks/useToast.js';

function isSafeHttpUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function toDateInputValue(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export default function ApplicationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('Wishlist');
  const [appliedDate, setAppliedDate] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [notes, setNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [generatingCover, setGeneratingCover] = useState(false);
  const [coverError, setCoverError] = useState('');
  const [coverGeneric, setCoverGeneric] = useState(false);
  const [copiedCover, setCopiedCover] = useState(false);

  const [generatingQuestions, setGeneratingQuestions] = useState(false);
  const [questionsError, setQuestionsError] = useState('');
  const [questionsGeneric, setQuestionsGeneric] = useState(false);
  const [copiedQuestions, setCopiedQuestions] = useState(false);

  const hydrateForm = useCallback((app) => {
    if (!app || typeof app !== 'object') return;
    setApplication(app);
    setCompany(app.company || '');
    setRole(app.role || '');
    setStatus(app.status || 'Wishlist');
    setAppliedDate(toDateInputValue(app.appliedDate));
    setJobUrl(app.jobUrl || '');
    setJobDescription(app.jobDescription || '');
    setNotes(app.notes || '');
  }, []);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchApplicationById(id);
      if (!data?.application) {
        setError('Application could not be loaded.');
        return;
      }
      hydrateForm(data.application);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load application.'));
    } finally {
      setLoading(false);
    }
  }, [id, hydrateForm]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleSave(e) {
    e.preventDefault();
    if (!company.trim() || !role.trim()) {
      showToast('Company and role are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const data = await updateApplication(id, {
        company: company.trim(),
        role: role.trim(),
        status,
        appliedDate: appliedDate || null,
        jobUrl: jobUrl.trim(),
        jobDescription,
        notes,
      });
      if (data?.application) {
        hydrateForm(data.application);
      }
      showToast('Changes saved.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save changes.'), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusSelect(nextStatus) {
    setStatus(nextStatus);
    try {
      const data = await updateApplicationStatus(id, nextStatus);
      if (data?.application) {
        setApplication(data.application);
      }
      showToast(`Status updated to ${nextStatus}.`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update status.'), 'error');
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteApplication(id);
      showToast('Application deleted.', 'success');
      navigate('/dashboard');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete application.'), 'error');
      setDeleting(false);
    }
  }

  const breadcrumb = (
    <div className="flex items-center gap-2 text-sm">
      <Link to="/dashboard" className="text-slate-500 hover:text-slate-900">
        Applications
      </Link>
      <span aria-hidden="true" className="text-slate-300">/</span>
      <span className="font-medium text-slate-900 truncate">
        {application ? `${application.company} — ${application.role}` : 'Details'}
      </span>
    </div>
  );

  return (
    <Layout
      breadcrumb={breadcrumb}
      action={
        application && (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete</span>
          </button>
        )
      }
    >
      <div className="mb-4">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Applications</span>
        </Link>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 animate-pulse space-y-4">
          <div className="h-6 w-64 bg-slate-200 rounded" />
          <div className="h-4 w-40 bg-slate-100 rounded" />
          <div className="h-32 w-full bg-slate-100 rounded" />
        </div>
      ) : error || !application ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
          <p className="text-sm text-rose-700">{error || 'Application not found.'}</p>
          <button
            type="button"
            onClick={loadDetail}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header summary bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold text-slate-900">{application.company}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                <span>{application.role}</span>
                <span aria-hidden="true">·</span>
                <StatusBadge status={status} />
                {isSafeHttpUrl(jobUrl) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <a
                      href={jobUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                    >
                      <span>Job posting</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="detail-quick-status" className="text-xs font-medium text-slate-500">
                Stage
              </label>
              <select
                id="detail-quick-status"
                value={status}
                onChange={(e) => handleStatusSelect(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Edit form */}
          <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="text-base font-semibold text-slate-900">Application Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="detail-company" className="block text-sm font-medium text-slate-700 mb-1">
                  Company
                </label>
                <input
                  id="detail-company"
                  type="text"
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="detail-role" className="block text-sm font-medium text-slate-700 mb-1">
                  Role
                </label>
                <input
                  id="detail-role"
                  type="text"
                  required
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="detail-appliedDate" className="block text-sm font-medium text-slate-700 mb-1">
                  Applied Date
                </label>
                <input
                  id="detail-appliedDate"
                  type="date"
                  value={appliedDate}
                  onChange={(e) => setAppliedDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="detail-jobUrl" className="block text-sm font-medium text-slate-700 mb-1">
                  Job Posting URL
                </label>
                <input
                  id="detail-jobUrl"
                  type="url"
                  value={jobUrl}
                  onChange={(e) => setJobUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="detail-jobDescription" className="block text-sm font-medium text-slate-700">
                  Job Description
                </label>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  {jobDescription.length} / 8000
                </span>
              </div>
              <textarea
                id="detail-jobDescription"
                rows={7}
                maxLength={8000}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the full job description..."
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="detail-notes" className="block text-sm font-medium text-slate-700 mb-1">
                Notes
              </label>
              <textarea
                id="detail-notes"
                rows={3}
                maxLength={5000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Recruiter contacts, interview takeaways, next steps..."
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>

          {/* AI Cover Letter */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Cover Letter</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Generated under 300 words using your uploaded resume excerpts and this job description.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {application.coverLetter && (
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(application.coverLetter);
                      setCopiedCover(true);
                      showToast('Cover letter copied.', 'success');
                      setTimeout(() => setCopiedCover(false), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    {copiedCover ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedCover ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={generatingCover}
                  onClick={async () => {
                    setCoverError('');
                    setGeneratingCover(true);
                    try {
                      if (
                        company.trim() !== (application.company || '') ||
                        role.trim() !== (application.role || '') ||
                        jobDescription !== (application.jobDescription || '')
                      ) {
                        await updateApplication(id, {
                          company: company.trim() || application.company,
                          role: role.trim() || application.role,
                          jobDescription,
                        });
                      }
                      const data = await generateCoverLetter(id);
                      if (data?.application) {
                        setApplication(data.application);
                      } else if (typeof data?.coverLetter === 'string') {
                        setApplication((prev) =>
                          prev ? { ...prev, coverLetter: data.coverLetter } : prev
                        );
                      } else {
                        throw new Error('Unexpected response from server.');
                      }
                      setCoverGeneric(Boolean(data.isGeneric));
                      showToast('Cover letter generated.', 'success');
                    } catch (err) {
                      const msg = getApiErrorMessage(err, 'Failed to generate cover letter.');
                      setCoverError(msg);
                      showToast(msg, 'error');
                    } finally {
                      setGeneratingCover(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  {generatingCover ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                  <span>
                    {generatingCover
                      ? 'Generating...'
                      : application.coverLetter
                        ? 'Regenerate cover letter'
                        : 'Generate cover letter'}
                  </span>
                </button>
              </div>
            </div>

            {coverError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {coverError}
              </div>
            )}

            {coverGeneric && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                No resume is currently uploaded, so this output is generic.{' '}
                <Link to="/resume" className="font-medium underline">
                  Upload your PDF resume
                </Link>{' '}
                to tailor it to your experience.
              </div>
            )}

            {application.coverLetter ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-5 text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                {application.coverLetter}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                No cover letter generated yet. Paste a job description above and click &ldquo;Generate cover letter&rdquo;.
              </p>
            )}
          </section>

          {/* AI Interview Questions */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Interview Questions</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Technical, behavioral, and role-specific questions tailored to this role.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {(application.interviewQuestions?.technical?.length > 0 ||
                  application.interviewQuestions?.behavioral?.length > 0 ||
                  application.interviewQuestions?.roleSpecific?.length > 0) && (
                  <button
                    type="button"
                    onClick={async () => {
                      const iq = application.interviewQuestions;
                      const formatted = [
                        'Technical Questions:',
                        ...(iq.technical || []).map((q, i) => `${i + 1}. ${q}`),
                        '',
                        'Behavioral Questions:',
                        ...(iq.behavioral || []).map((q, i) => `${i + 1}. ${q}`),
                        '',
                        'Role-Specific Questions:',
                        ...(iq.roleSpecific || []).map((q, i) => `${i + 1}. ${q}`),
                      ].join('\n');
                      await navigator.clipboard.writeText(formatted);
                      setCopiedQuestions(true);
                      showToast('Interview questions copied.', 'success');
                      setTimeout(() => setCopiedQuestions(false), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    {copiedQuestions ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedQuestions ? 'Copied' : 'Copy all'}</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={generatingQuestions}
                  onClick={async () => {
                    setQuestionsError('');
                    setGeneratingQuestions(true);
                    try {
                      if (
                        company.trim() !== (application.company || '') ||
                        role.trim() !== (application.role || '') ||
                        jobDescription !== (application.jobDescription || '')
                      ) {
                        await updateApplication(id, {
                          company: company.trim() || application.company,
                          role: role.trim() || application.role,
                          jobDescription,
                        });
                      }
                      const data = await generateInterviewQuestions(id);
                      if (data?.application) {
                        setApplication(data.application);
                      } else if (data?.interviewQuestions) {
                        setApplication((prev) =>
                          prev ? { ...prev, interviewQuestions: data.interviewQuestions } : prev
                        );
                      } else {
                        throw new Error('Unexpected response from server.');
                      }
                      setQuestionsGeneric(Boolean(data.isGeneric));
                      showToast('Interview questions generated.', 'success');
                    } catch (err) {
                      const msg = getApiErrorMessage(err, 'Failed to generate interview questions.');
                      setQuestionsError(msg);
                      showToast(msg, 'error');
                    } finally {
                      setGeneratingQuestions(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  {generatingQuestions ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <HelpCircle className="w-4 h-4" />
                  )}
                  <span>
                    {generatingQuestions
                      ? 'Generating...'
                      : application.interviewQuestions?.technical?.length > 0
                        ? 'Regenerate interview questions'
                        : 'Generate interview questions'}
                  </span>
                </button>
              </div>
            </div>

            {questionsError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {questionsError}
              </div>
            )}

            {questionsGeneric && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                No resume is currently uploaded, so these questions are general for the role.{' '}
                <Link to="/resume" className="font-medium underline">
                  Upload your PDF resume
                </Link>{' '}
                to ground them in your background.
              </div>
            )}

            {application.interviewQuestions?.technical?.length > 0 ||
            application.interviewQuestions?.behavioral?.length > 0 ||
            application.interviewQuestions?.roleSpecific?.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
                {[
                  { title: 'Technical', items: application.interviewQuestions.technical || [] },
                  { title: 'Behavioral', items: application.interviewQuestions.behavioral || [] },
                  { title: 'Role-Specific', items: application.interviewQuestions.roleSpecific || [] },
                ].map((group) => (
                  <div key={group.title} className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-200 pb-2">
                      {group.title}
                    </h3>
                    <ol className="space-y-2.5 text-sm text-slate-700">
                      {group.items.map((q, idx) => (
                        <li key={`${group.title}-${idx}`} className="flex gap-2 leading-relaxed">
                          <span className="font-mono text-xs text-slate-400 tabular-nums pt-0.5 shrink-0">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <span>{q}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                No interview questions generated yet. Click &ldquo;Generate interview questions&rdquo; to prepare.
              </p>
            )}
          </section>
        </div>
      )}

      {/* Delete confirmation modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            className="w-full max-w-sm bg-white border border-slate-200 rounded-xl p-6 shadow-lg"
          >
            <h2 id="delete-dialog-title" className="text-base font-semibold text-slate-900">
              Delete application?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              This will permanently remove {application?.company} ({application?.role}) from your tracker.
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
