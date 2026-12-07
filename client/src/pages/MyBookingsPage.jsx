import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { RefreshCw, AlertCircle, CalendarCheck2, Clock, CheckCircle2, XOctagon, Layers } from 'lucide-react';
import { getMyBookings, updateBookingStatus } from '../services/bookingService';
import { BookingCard } from '../components/bookings/BookingCard';
import { BookingFilters } from '../components/bookings/BookingFilters';
import { BookingEmptyState } from '../components/bookings/BookingEmptyState';

export const MyBookingsPage = () => {
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [cancellingId, setCancellingId] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [actionError, setActionError] = useState('');

  const fetchBookings = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const result = await getMyBookings({ page, limit: 10 });
      setBookings(Array.isArray(result.data) ? result.data : []);
      if (result.pagination) {
        setPagination(result.pagination);
      }
    } catch (err) {
      setError(err?.message || 'Unable to load your bookings. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings(1);
  }, [fetchBookings]);

  const summary = useMemo(() => {
    const total = bookings.length;
    const pending = bookings.filter((b) => b.status === 'pending').length;
    const confirmed = bookings.filter((b) => b.status === 'confirmed').length;
    const closed = bookings.filter((b) => b.status === 'rejected' || b.status === 'cancelled').length;
    return { total, pending, confirmed, closed };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (activeTab === 'visit' && b.requestType !== 'visit') return false;
      if (activeTab === 'booking' && b.requestType !== 'booking') return false;
      if (activeTab === 'pending' && b.status !== 'pending') return false;
      if (activeTab === 'confirmed' && b.status !== 'confirmed') return false;
      if (activeTab === 'cancelled' && b.status !== 'cancelled') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const prop = b.propertyId && typeof b.propertyId === 'object' ? b.propertyId : {};
        const name = (prop.name || prop.title || '').toLowerCase();
        const address = (prop.address || '').toLowerCase();
        if (!name.includes(q) && !address.includes(q)) return false;
      }

      return true;
    });
  }, [bookings, activeTab, searchQuery]);

  const handleConfirmCancel = async () => {
    if (!confirmTarget || cancellingId) return;
    const targetId = confirmTarget._id || confirmTarget.id;

    setCancellingId(targetId);
    setActionError('');
    try {
      await updateBookingStatus(targetId, 'cancelled');
      setConfirmTarget(null);
      await fetchBookings(pagination.page);
    } catch (err) {
      setActionError(err?.message || 'Failed to cancel booking.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">My Bookings</h1>
          <p className="text-sm text-slate-500 mt-1">
            Track your scheduled property visits and bed reservation requests.
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchBookings(pagination.page)}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-sm disabled:opacity-50 transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Bookings', value: summary.total, icon: Layers, color: 'text-indigo-600 bg-indigo-50' },
          { label: 'Pending Requests', value: summary.pending, icon: Clock, color: 'text-amber-600 bg-amber-50' },
          { label: 'Confirmed', value: summary.confirmed, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Rejected / Cancelled', value: summary.closed, icon: XOctagon, color: 'text-rose-600 bg-rose-50' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center gap-3.5">
              <div className={`p-2.5 rounded-xl ${card.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className="text-xl font-bold text-slate-900">{card.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <BookingFilters
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {/* Action Error */}
      {actionError && (
        <div role="alert" className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="space-y-4" aria-label="Loading bookings">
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
          <h3 className="text-sm font-bold text-slate-900">Failed to load bookings</h3>
          <p className="text-xs text-slate-500">{error}</p>
          <button
            type="button"
            onClick={() => fetchBookings(pagination.page)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
          >
            Try Again
          </button>
        </div>
      ) : filteredBookings.length === 0 ? (
        <BookingEmptyState
          hasFilters={activeTab !== 'all' || searchQuery.trim().length > 0}
          onResetFilters={() => {
            setActiveTab('all');
            setSearchQuery('');
          }}
        />
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => (
            <BookingCard
              key={booking._id || booking.id}
              booking={booking}
              onCancelClick={(b) => setConfirmTarget(b)}
              isCancelling={cancellingId === (booking._id || booking.id)}
            />
          ))}

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t border-slate-200">
              <p className="text-xs text-slate-500">
                Page {pagination.page} of {pagination.pages} ({pagination.total} total)
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => fetchBookings(pagination.page - 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => fetchBookings(pagination.page + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Cancellation Confirmation Dialog */}
      {confirmTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-dialog-title"
          onClick={() => !cancellingId && setConfirmTarget(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
                <CalendarCheck2 className="w-5 h-5" />
              </div>
              <h3 id="cancel-dialog-title" className="text-base font-bold text-slate-900">
                Cancel Booking Request?
              </h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to cancel this pending{' '}
              {confirmTarget.requestType === 'booking' ? 'bed reservation' : 'visit request'}? This
              action cannot be undone.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={Boolean(cancellingId)}
                onClick={() => setConfirmTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Keep Request
              </button>
              <button
                type="button"
                disabled={Boolean(cancellingId)}
                onClick={handleConfirmCancel}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-60"
              >
                {cancellingId ? 'Cancelling...' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyBookingsPage;
