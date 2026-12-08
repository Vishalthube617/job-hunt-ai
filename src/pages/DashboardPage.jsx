import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, ArrowUpRight, Briefcase } from 'lucide-react';
import Layout from '../components/Layout.jsx';
import ApplicationModal from '../components/ApplicationModal.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  APPLICATION_STATUSES,
  fetchApplications,
  updateApplicationStatus,
} from '../api/applications.js';
import { getApiErrorMessage } from '../api/client.js';
import { useToast } from '../hooks/useToast.js';

const FILTER_TABS = ['All', ...APPLICATION_STATUSES];

const EMPTY_COUNTS = {
  All: 0,
  Wishlist: 0,
  Applied: 0,
  Interview: 0,
  Offer: 0,
  Rejected: 0,
};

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

export default function DashboardPage() {
  const { showToast } = useToast();
  const [applications, setApplications] = useState([]);
  const [counts, setCounts] = useState(EMPTY_COUNTS);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sort, setSort] = useState('-createdAt');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchApplications({
        status: statusFilter,
        search: debouncedSearch,
        sort,
      });
      setApplications(data.applications || []);
      setCounts(data.counts || EMPTY_COUNTS);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load applications.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch, sort]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  async function handleQuickStatusChange(id, nextStatus) {
    try {
      await updateApplicationStatus(id, nextStatus);
      showToast(`Moved to ${nextStatus}.`, 'success');
      loadApplications();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update status.'), 'error');
    }
  }

  return (
    <Layout
      title="Applications"
      action={
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Application</span>
        </button>
      }
    >
      <div className="space-y-6">
        {/* Status summary and segmented filter */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {FILTER_TABS.map((tab) => {
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`text-left rounded-lg border px-4 py-3 transition-colors ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className={`text-xs font-medium ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                  {tab}
                </div>
                <div className="mt-1 text-xl font-semibold font-mono tabular-nums">
                  {counts[tab] ?? 0}
                </div>
              </button>
            );
          })}
        </div>

        {/* Search & sort toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by company or role..."
              aria-label="Search applications"
              className="w-full rounded-lg border border-slate-200 bg-white pl-10 pr-4 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="sort-select" className="text-xs font-medium text-slate-500 whitespace-nowrap">
              Sort by
            </label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="-createdAt">Newest added</option>
              <option value="createdAt">Oldest added</option>
              <option value="-appliedDate">Recently applied</option>
              <option value="company">Company A–Z</option>
            </select>
          </div>
        </div>

        {/* Applications table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {error ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm text-rose-700">{error}</p>
              <button
                type="button"
                onClick={loadApplications}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Retry
              </button>
            </div>
          ) : loading ? (
            <div className="divide-y divide-slate-100">
              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="px-6 py-4 flex items-center justify-between gap-4 animate-pulse">
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-40 bg-slate-200 rounded" />
                    <div className="h-3 w-56 bg-slate-100 rounded" />
                  </div>
                  <div className="h-4 w-20 bg-slate-100 rounded" />
                </div>
              ))}
            </div>
          ) : applications.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
                <Briefcase className="w-5 h-5" />
              </div>
              <h2 className="text-base font-semibold text-slate-900">
                {statusFilter !== 'All' || debouncedSearch
                  ? 'No matching applications'
                  : 'No applications tracked yet'}
              </h2>
              <p className="mt-1 text-sm text-slate-500 max-w-sm mx-auto">
                {statusFilter !== 'All' || debouncedSearch
                  ? 'Try clearing your active status filter or search query.'
                  : 'Add your first target role to track progress and prepare tailored materials.'}
              </p>
              <div className="mt-5">
                {statusFilter !== 'All' || debouncedSearch ? (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('All');
                      setSearchInput('');
                    }}
                    className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                  >
                    Reset filters
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setModalOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add First Application</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-6">Company &amp; Role</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Applied</th>
                    <th className="py-3 px-6 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {applications.map((app) => (
                    <tr key={app._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-6">
                        <Link
                          to={`/applications/${app._id}`}
                          className="font-medium text-slate-900 hover:text-blue-600 transition-colors block"
                        >
                          {app.company}
                        </Link>
                        <div className="text-xs text-slate-500 mt-0.5">{app.role}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <StatusBadge status={app.status} />
                          <select
                            aria-label={`Change status for ${app.company} ${app.role}`}
                            value={app.status}
                            onChange={(e) => handleQuickStatusChange(app._id, e.target.value)}
                            className="text-xs text-slate-500 bg-transparent border border-slate-200 rounded px-1.5 py-1 hover:border-slate-300 focus:border-blue-600 focus:outline-none"
                          >
                            {APPLICATION_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                        {formatDate(app.appliedDate || app.createdAt)}
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <Link
                          to={`/applications/${app._id}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                        >
                          <span>Open</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ApplicationModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={() => loadApplications()}
      />
    </Layout>
  );
}
