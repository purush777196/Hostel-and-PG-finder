import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  getAdminDashboard,
  getPendingProperties,
  approveProperty,
  rejectProperty,
} from '../services/adminService';
import { AdminSidebar } from '../components/admin/AdminSidebar';
import { AdminHeader } from '../components/admin/AdminHeader';
import { AdminStatsCards } from '../components/admin/AdminStatsCards';
import { ModerationFilters } from '../components/admin/ModerationFilters';
import { PendingPropertiesTable } from '../components/admin/PendingPropertiesTable';
import { PropertyDetailsModal } from '../components/admin/PropertyDetailsModal';
import { AdminEmptyState } from '../components/admin/AdminEmptyState';
import { AdminLoadingState } from '../components/admin/AdminLoadingState';

export const AdminPanelPage = () => {
  const [activeSection, setActiveSection] = useState('overview');
  const [stats, setStats] = useState(null);
  const [pendingProperties, setPendingProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(false);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('-createdAt');

  const [selectedProperty, setSelectedProperty] = useState(null);
  const [moderationTarget, setModerationTarget] = useState(null); // { property, action: 'approve' | 'reject' }
  const [rejectionReason, setRejectionReason] = useState('');
  const [isModerating, setIsModerating] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const fetchAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    setAuthError(false);

    try {
      const [dashboardRes, pendingRes] = await Promise.all([
        getAdminDashboard(),
        getPendingProperties({ sort: sortOrder, limit: 20 }),
      ]);
      setStats(dashboardRes.data || null);
      setPendingProperties(Array.isArray(pendingRes.data) ? pendingRes.data : []);
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        setAuthError(true);
      } else {
        setError(err?.message || 'Unable to load admin dashboard data.');
      }
    } finally {
      setLoading(false);
    }
  }, [sortOrder]);

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  const filteredProperties = useMemo(() => {
    if (!searchQuery.trim()) return pendingProperties;
    const q = searchQuery.toLowerCase();
    return pendingProperties.filter((p) => {
      const name = (p.name || p.title || '').toLowerCase();
      const city = (p.city || '').toLowerCase();
      return name.includes(q) || city.includes(q);
    });
  }, [pendingProperties, searchQuery]);

  const handleConfirmModeration = async () => {
    if (!moderationTarget || isModerating) return;
    const { property, action } = moderationTarget;
    const id = property._id || property.id;

    if (action === 'reject' && !rejectionReason.trim()) {
      setFeedback({ type: 'error', message: 'Please provide a rejection reason.' });
      return;
    }

    setIsModerating(true);
    setFeedback({ type: '', message: '' });

    try {
      if (action === 'approve') {
        await approveProperty(id);
      } else {
        await rejectProperty(id, rejectionReason.trim());
      }
      setModerationTarget(null);
      setSelectedProperty(null);
      setRejectionReason('');
      setFeedback({
        type: 'success',
        message: `Property ${action === 'approve' ? 'approved' : 'rejected'} successfully.`,
      });
      await fetchAdminData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || `Failed to ${action} property.`,
      });
    } finally {
      setIsModerating(false);
    }
  };

  if (authError) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-10 text-center space-y-3 max-w-lg mx-auto my-8">
        <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900">Admin Access Required</h2>
        <p className="text-xs text-slate-600">
          You must be signed in with an administrator account to view this page.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      <AdminSidebar activeSection={activeSection} onSelectSection={setActiveSection} />

      <div className="flex-1 space-y-6">
        <AdminHeader onRefresh={fetchAdminData} loading={loading} />

        {feedback.message && (
          <div
            role="alert"
            className={`flex items-center gap-2 p-3.5 rounded-xl border text-xs ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {error && (
          <div role="alert" className="bg-white rounded-2xl border border-rose-200 p-6 text-center space-y-2.5">
            <AlertCircle className="w-7 h-7 text-rose-500 mx-auto" />
            <p className="text-xs text-slate-600">{error}</p>
            <button
              type="button"
              onClick={fetchAdminData}
              className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
            >
              Retry
            </button>
          </div>
        )}

        {activeSection === 'overview' && <AdminStatsCards stats={stats} />}

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Pending Property Moderation</h2>
            <span className="text-xs font-semibold text-slate-500">
              {filteredProperties.length} pending
            </span>
          </div>

          <ModerationFilters
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sortOrder={sortOrder}
            onSortChange={setSortOrder}
          />

          {loading ? (
            <AdminLoadingState />
          ) : filteredProperties.length === 0 ? (
            <AdminEmptyState />
          ) : (
            <PendingPropertiesTable
              properties={filteredProperties}
              isModerating={isModerating}
              onViewDetails={(p) => setSelectedProperty(p)}
              onApprove={(p) => setModerationTarget({ property: p, action: 'approve' })}
              onReject={(p) => {
                setRejectionReason('');
                setModerationTarget({ property: p, action: 'reject' });
              }}
            />
          )}
        </div>
      </div>

      <PropertyDetailsModal
        property={selectedProperty}
        isModerating={isModerating}
        onClose={() => setSelectedProperty(null)}
        onApprove={(p) => setModerationTarget({ property: p, action: 'approve' })}
        onReject={(p) => {
          setRejectionReason('');
          setModerationTarget({ property: p, action: 'reject' });
        }}
      />

      {/* Confirmation Dialog */}
      {moderationTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => !isModerating && setModerationTarget(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-slate-900">
              {moderationTarget.action === 'approve' ? 'Approve Property?' : 'Reject Property?'}
            </h3>
            <p className="text-xs text-slate-600">
              {moderationTarget.action === 'approve'
                ? 'This property will become visible in public search results.'
                : 'Please provide a clear reason for rejecting this listing.'}
            </p>

            {moderationTarget.action === 'reject' && (
              <textarea
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Enter rejection reason..."
                aria-label="Rejection reason"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isModerating}
                onClick={() => setModerationTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isModerating}
                onClick={handleConfirmModeration}
                className={`px-4 py-2 rounded-xl text-white text-xs font-semibold disabled:opacity-60 ${
                  moderationTarget.action === 'approve'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {isModerating
                  ? 'Processing...'
                  : moderationTarget.action === 'approve'
                    ? 'Yes, Approve'
                    : 'Yes, Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanelPage;
