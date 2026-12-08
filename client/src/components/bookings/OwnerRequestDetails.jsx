import React from 'react';
import { X, Calendar, BedDouble, User, Phone, Mail, MapPin, CheckCircle2, XCircle } from 'lucide-react';
import { BookingStatusBadge } from './BookingStatusBadge';

const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const OwnerRequestDetails = ({ booking, onClose, onConfirm, onReject, isUpdating }) => {
  if (!booking) return null;

  const property =
    booking.propertyId && typeof booking.propertyId === 'object' ? booking.propertyId : {};
  const seeker =
    booking.seekerId && typeof booking.seekerId === 'object' ? booking.seekerId : {};
  const propertyName = property.name || property.title || 'Property';
  const propertyAddress = [property.address, property.city].filter(Boolean).join(', ');
  const isPending = booking.status === 'pending';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-request-details-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <h2 id="owner-request-details-title" className="text-base font-bold text-slate-900">
              Request Details
            </h2>
            <BookingStatusBadge status={booking.status} />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Property
            </p>
            <p className="font-bold text-slate-900">{propertyName}</p>
            {propertyAddress && (
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5" />
                <span>{propertyAddress}</span>
              </p>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Seeker Information
            </p>
            <div className="space-y-1.5 text-xs text-slate-700">
              <p className="flex items-center gap-2 font-semibold text-slate-900">
                <User className="w-4 h-4 text-indigo-600" />
                <span>{seeker.name || 'Seeker'}</span>
              </p>
              {seeker.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-slate-400" />
                  <span>{seeker.phone}</span>
                </p>
              )}
              {seeker.email && (
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <span>{seeker.email}</span>
                </p>
              )}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-slate-400 block">Request Type</span>
              <span className="font-semibold text-slate-800 inline-flex items-center gap-1 mt-0.5">
                {booking.requestType === 'booking' ? (
                  <>
                    <BedDouble className="w-3.5 h-3.5 text-indigo-600" />
                    Bed Reservation
                  </>
                ) : (
                  <>
                    <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                    Property Visit
                  </>
                )}
              </span>
            </div>
            {booking.requestType === 'booking' && booking.sharingType && (
              <div>
                <span className="text-slate-400 block">Sharing Type</span>
                <span className="font-semibold text-slate-800 mt-0.5 block">
                  {booking.sharingType}-Sharing
                </span>
              </div>
            )}
            <div>
              <span className="text-slate-400 block">Preferred Date</span>
              <span className="font-semibold text-slate-800 mt-0.5 block">
                {formatDate(booking.preferredDate)}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Submitted On</span>
              <span className="font-semibold text-slate-800 mt-0.5 block">
                {formatDate(booking.createdAt)}
              </span>
            </div>
          </div>

          {isPending && (
            <div className="border-t border-slate-100 pt-4 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onReject?.(booking)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold disabled:opacity-50"
              >
                <XCircle className="w-4 h-4" />
                <span>Reject</span>
              </button>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onConfirm?.(booking)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm Request</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OwnerRequestDetails;
