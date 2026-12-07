import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  BedDouble,
  CheckCircle2,
  Clock,
  MapPin,
  Plus,
  Minus,
  Pencil,
  Trash2,
  AlertCircle,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  getMyProperties,
  updateBedAvailability,
  deleteProperty,
} from '../../services/propertyService';

const GENDER_LABELS = {
  boys: 'Boys Only',
  girls: 'Girls Only',
  'co-ed': 'Co-ed',
};

const GENDER_BADGE_CLASSES = {
  boys: 'bg-sky-50 text-sky-700 border-sky-200',
  girls: 'bg-pink-50 text-pink-700 border-pink-200',
  'co-ed': 'bg-violet-50 text-violet-700 border-violet-200',
};

export const OwnerDashboard = ({ onNavigate }) => {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingBedKey, setUpdatingBedKey] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const navigateTo = useCallback(
    (path) => {
      if (onNavigate) {
        onNavigate(path);
      } else {
        window.history.pushState({}, '', path);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
    },
    [onNavigate]
  );

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getMyProperties();
      setProperties(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load your PG listings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const kpis = useMemo(() => {
    return properties.reduce(
      (acc, prop) => {
        acc.totalProperties += 1;
        if (!prop.isApproved) acc.pendingApproval += 1;
        (prop.rooms || []).forEach((room) => {
          acc.totalBeds += Number(room.totalBeds || 0);
          acc.availableBeds += Number(room.availableBeds || 0);
        });
        return acc;
      },
      { totalProperties: 0, totalBeds: 0, availableBeds: 0, pendingApproval: 0 }
    );
  }, [properties]);

  const handleAdjustBeds = async (propertyId, room, delta) => {
    const nextBeds = room.availableBeds + delta;
    if (nextBeds < 0 || nextBeds > room.totalBeds) return;

    const key = `${propertyId}:${room.sharingType}`;
    setUpdatingBedKey(key);
    setError('');

    try {
      const res = await updateBedAvailability(propertyId, {
        sharingType: room.sharingType,
        availableBeds: nextBeds,
      });
      setProperties((prev) =>
        prev.map((item) => (item._id === propertyId ? res.data : item))
      );
    } catch (err) {
      setError(err.message || 'Could not update bed availability.');
    } finally {
      setUpdatingBedKey('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await deleteProperty(deleteTarget._id);
      setProperties((prev) => prev.filter((item) => item._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message || 'Failed to delete property.');
    } finally {
      setDeleting(false);
    }
  };

  const kpiCards = [
    {
      label: 'Total Properties',
      value: kpis.totalProperties,
      icon: Building2,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Total Beds',
      value: kpis.totalBeds,
      icon: BedDouble,
      color: 'bg-slate-100 text-slate-700',
    },
    {
      label: 'Available Beds',
      value: kpis.availableBeds,
      icon: CheckCircle2,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Pending Approval',
      value: kpis.pendingApproval,
      icon: Clock,
      color: 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-1">
            Owner Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            My PG &amp; Hostel Listings
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage property details, room pricing, and real-time bed availability.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchListings}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => navigateTo('/owner/properties/new')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add New PG</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4"
            >
              <div className={`p-3 rounded-xl ${card.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-0.5">{card.value}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Error Banner */}
      {error && (
        <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError('')}
            className="text-xs font-semibold underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Content Area */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 flex flex-col items-center justify-center text-slate-500">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mb-3" />
          <p className="text-sm font-medium">Loading your listings...</p>
        </div>
      ) : properties.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
            <Building2 className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">No PG listings yet</h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto mt-1 mb-6">
            List your hostel or PG with room pricing, amenities, and photos so students and
            professionals can discover it.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('/owner/properties/new')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Your First PG</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {properties.map((property) => {
            const thumbnail = property.images?.[0]?.url;
            return (
              <article
                key={property._id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col"
              >
                {/* Top Row: Thumbnail & Basic Info */}
                <div className="p-5 flex flex-col sm:flex-row gap-4 border-b border-slate-100">
                  <div className="w-full sm:w-32 h-36 sm:h-28 rounded-xl bg-slate-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                    {thumbnail ? (
                      <img
                        src={thumbnail}
                        alt={property.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Building2 className="w-8 h-8 text-slate-400" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h2 className="text-lg font-bold text-slate-900 truncate">
                        {property.name}
                      </h2>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          property.isApproved
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {property.isApproved ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" />
                            Approved
                          </>
                        ) : (
                          <>
                            <Clock className="w-3 h-3" />
                            Pending
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate">
                        {property.location?.locality}, {property.location?.city}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <span
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${
                          GENDER_BADGE_CLASSES[property.genderType] ||
                          'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {GENDER_LABELS[property.genderType] || property.genderType}
                      </span>
                      {(property.amenities || []).slice(0, 3).map((amenity) => (
                        <span
                          key={amenity}
                          className="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-600"
                        >
                          {amenity}
                        </span>
                      ))}
                      {(property.amenities || []).length > 3 && (
                        <span className="text-xs text-slate-400">
                          +{property.amenities.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Room Breakdown & Quick Bed Controls */}
                <div className="p-5 space-y-2.5 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Room Inventory &amp; Quick Bed Availability
                  </p>
                  <div className="space-y-2">
                    {(property.rooms || []).map((room) => {
                      const busy = updatingBedKey === `${property._id}:${room.sharingType}`;
                      return (
                        <div
                          key={room._id || room.sharingType}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-100"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-800 capitalize">
                              {room.sharingType}
                            </p>
                            <p className="text-xs text-slate-500">
                              ₹{Number(room.monthlyRent).toLocaleString('en-IN')}/mo
                            </p>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <span className="text-xs font-medium text-slate-600">
                              <strong className="text-slate-900">{room.availableBeds}</strong> /{' '}
                              {room.totalBeds} beds
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                aria-label={`Decrease available beds for ${room.sharingType}`}
                                disabled={busy || room.availableBeds <= 0}
                                onClick={() => handleAdjustBeds(property._id, room, -1)}
                                className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Increase available beds for ${room.sharingType}`}
                                disabled={busy || room.availableBeds >= room.totalBeds}
                                onClick={() => handleAdjustBeds(property._id, room, 1)}
                                className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Action Footer */}
                <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => navigateTo(`/owner/properties/${property._id}/edit`)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(property)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Delete Property Listing?</h3>
            <p className="text-sm text-slate-600">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-slate-900">{deleteTarget.name}</span>? This
              action cannot be undone and will remove all uploaded photos.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors disabled:opacity-60"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Delete Listing</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OwnerDashboard;
