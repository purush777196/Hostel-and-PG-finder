import React from 'react';
import { Calendar, BedDouble, MapPin, Clock, XCircle, Loader2, Building2 } from 'lucide-react';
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

export const BookingCard = ({ booking, onCancelClick, isCancelling }) => {
  const property = booking?.propertyId && typeof booking.propertyId === 'object' ? booking.propertyId : {};
  const propertyName = property.name || property.title || 'Hostel / PG Property';
  const propertyAddress = [property.address, property.city].filter(Boolean).join(', ');
  const propertyImage = Array.isArray(property.images) ? property.images[0] : property.image;
  const isPending = booking?.status === 'pending';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col sm:flex-row gap-4 justify-between">
      <div className="flex gap-4">
        {/* Thumbnail */}
        <div className="w-20 h-20 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
          {propertyImage ? (
            <img src={propertyImage} alt={propertyName} className="w-full h-full object-cover" />
          ) : (
            <Building2 className="w-7 h-7 text-slate-400" />
          )}
        </div>

        {/* Details */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">{propertyName}</h3>
            <BookingStatusBadge status={booking?.status} />
          </div>

          {propertyAddress && (
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{propertyAddress}</span>
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 font-medium text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
              {booking?.requestType === 'booking' ? (
                <>
                  <BedDouble className="w-3.5 h-3.5" />
                  <span>Bed Reservation</span>
                </>
              ) : (
                <>
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Property Visit</span>
                </>
              )}
            </span>

            {booking?.requestType === 'booking' && booking?.sharingType && (
              <span className="font-medium text-slate-700">{booking.sharingType}-Sharing</span>
            )}

            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Preferred: {formatDate(booking?.preferredDate)}</span>
            </span>

            <span className="inline-flex items-center gap-1 text-slate-400">
              <Clock className="w-3.5 h-3.5" />
              <span>Requested: {formatDate(booking?.createdAt)}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Actions */}
      {isPending && (
        <div className="flex sm:flex-col justify-end items-end flex-shrink-0">
          <button
            type="button"
            onClick={() => onCancelClick?.(booking)}
            disabled={isCancelling}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold disabled:opacity-50 transition-colors"
          >
            {isCancelling ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <XCircle className="w-3.5 h-3.5" />
            )}
            <span>{isCancelling ? 'Cancelling...' : 'Cancel Request'}</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default BookingCard;
