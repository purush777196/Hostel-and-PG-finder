import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Clock,
  XCircle,
  Ban,
  Inbox,
} from 'lucide-react';
import { getOwnerBookings, updateBookingStatus } from '../../services/bookingService';
import { OwnerRequestCard } from './OwnerRequestCard';
import { OwnerRequestFilters } from './OwnerRequestFilters';
import { OwnerRequestDetails } from './OwnerRequestDetails';

export const OwnerRequestsTab = () => {
  const [requests, setRequests] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // { booking, nextStatus: 'confirmed' | 'rejected' }
  const [isUpdating, setIsUpdating] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const fetchRequests = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const result = await getOwnerBookings({ page, limit: 10 });
      setRequests(Array.isArray(result.data) ? result.data : []);
      if (result.pagination) {
        setPagination(result.pagination);
      }
    } catch (err) {
      setError(err?.message || 'Unable to load incoming requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests(1);
  }, [fetchRequests]);

  const summary = useMemo(() => {
    return {
      total: requests.length,
      pending: requests.filter((r) => r.status === 'pending').length,
      confirmed: requests.filter((r) => r.status === 'confirmed').length,
      rejected: requests.filter((r) => r.status === 'rejected').length,
      cancelled: requests.filter((r) => r.status === 'cancelled').length,
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      if (activeTab !== 'all' && r.status !== activeTab) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const prop = r.propertyId && typeof r.propertyId === 'object' ? r.propertyId : {};
        const seeker = r.seekerId && typeof r.seekerId === 'object' ? r.seekerId : {};
        const propName = (prop.name || prop.title || '').toLowerCase();
        const seekerName = (seeker.name || '').toLowerCase();
        if (!propName.includes(q) && !seekerName.includes(q)) return false;
      }

      return true;
    });
  }, [requests, activeTab, searchQuery]);

  const executeStatusUpdate = async () => {
    if (!confirmAction || isUpdating) return;
    const { booking, nextStatus } = confirmAction;
    const id = booking._id || booking.id;

    setIsUpdating(true);
    setFeedback({ type: '', message: '' });

    try {
      await updateBookingStatus(id, nextStatus);
      setConfirmAction(null);
      setSelectedRequest(null);
      setFeedback({
        type: 'success',
        message: `Request ${nextStatus} successfully.`,
      });
      await fetchRequests(pagination.page);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || `Failed to ${nextStatus} request.`,
      });
      setConfirmAction(null);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Incoming Booking & Visit Requests</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Review, confirm, or reject seeker requests for your properties.
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchRequests(pagination.page)}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-sm disabled:opacity-50 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total', value: summary.total, icon: Inbox, color: 'text-indigo-600 bg-indigo-50' },
          { label: 'Pending', value: summary.pending, icon: Clock, color: 'text-amber-600 bg-amber-50' },
          { label: 'Confirmed', value: summary.confirmed, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Rejected', value: summary.rejected, icon: XCircle, color: 'text-rose-600 bg-rose-50' },
          { label: 'Cancelled', value: summary.cancelled, icon: Ban, color: 'text-slate-600 bg-slate-100' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center gap-3">
              <div className={`p-2 rounded-xl ${card.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-500">{card.label}</p>
                <p className="text-lg font-bold text-slate-900">{card.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <OwnerRequestFilters
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {/* Feedback Banner */}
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

      {/* List */}
      {loading ? (
        <div className="space-y-4" aria-label="Loading incoming requests">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl border border-slate-200 p-5 animate-pulse flex gap-4">
              <div className="w-20 h-20 rounded-xl bg-slate-200" />
              <div className="flex-1 space-y-2.5 py-1">
                <div className="h-4 bg-slate-200 rounded w-1/3" />
                <div className="h-3 bg-slate-100 rounded w-1/2" />
                <div className="h-3 bg-slate-100 rounded w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
          <h3 className="text-sm font-bold text-slate-900">Failed to load requests</h3>
          <p className="text-xs text-slate-500">{error}</p>
          <button
            type="button"
            onClick={() => fetchRequests(pagination.page)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
          >
            Try Again
          </button>
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <Inbox className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="text-sm font-bold text-slate-900">No requests found</h3>
          <p className="text-xs text-slate-500">
            {activeTab !== 'all' || searchQuery.trim()
              ? 'Try clearing your search or switching status tabs.'
              : 'Incoming visit and bed reservation requests will appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((booking) => (
            <OwnerRequestCard
              key={booking._id || booking.id}
              booking={booking}
              isUpdating={isUpdating}
              onViewDetails={(b) => setSelectedRequest(b)}
              onConfirm={(b) => setConfirmAction({ booking: b, nextStatus: 'confirmed' })}
              onReject={(b) => setConfirmAction({ booking: b, nextStatus: 'rejected' })}
            />
          ))}

          {pagination.pages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t border-slate-200">
              <p className="text-xs text-slate-500">
                Page {pagination.page} of {pagination.pages} ({pagination.total} total)
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => fetchRequests(pagination.page - 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => fetchRequests(pagination.page + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Details Modal */}
      <OwnerRequestDetails
        booking={selectedRequest}
        isUpdating={isUpdating}
        onClose={() => setSelectedRequest(null)}
        onConfirm={(b) => setConfirmAction({ booking: b, nextStatus: 'confirmed' })}
        onReject={(b) => setConfirmAction({ booking: b, nextStatus: 'rejected' })}
      />

      {/* Confirmation Dialog */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => !isUpdating && setConfirmAction(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-slate-900">
              {confirmAction.nextStatus === 'confirmed' ? 'Confirm Request?' : 'Reject Request?'}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {confirmAction.nextStatus === 'confirmed'
                ? 'Confirming a bed reservation will automatically decrement available beds for this property.'
                : 'Are you sure you want to reject this request?'}
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isUpdating}
                onClick={executeStatusUpdate}
                className={`px-4 py-2 rounded-xl text-white text-xs font-semibold disabled:opacity-60 ${
                  confirmAction.nextStatus === 'confirmed'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {isUpdating
                  ? 'Updating...'
                  : confirmAction.nextStatus === 'confirmed'
                    ? 'Yes, Confirm'
                    : 'Yes, Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OwnerRequestsTab;
