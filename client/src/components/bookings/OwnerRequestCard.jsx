import React from 'react';
import {
  Calendar,
  BedDouble,
  User,
  Phone,
  Mail,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  Building2,
} from 'lucide-react';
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

export const OwnerRequestCard = ({
  booking,
  onConfirm,
  onReject,
  onViewDetails,
  isUpdating,
}) => {
  const property =
    booking?.propertyId && typeof booking.propertyId === 'object' ? booking.propertyId : {};
  const seeker =
    booking?.seekerId && typeof booking.seekerId === 'object' ? booking.seekerId : {};

  const propertyName = property.name || property.title || 'Property';
  const propertyImage = Array.isArray(property.images) ? property.images[0] : property.image;
  const seekerName = seeker.name || 'Seeker';
  const isPending = booking?.status === 'pending';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col lg:flex-row gap-4 justify-between">
      <div className="flex gap-4">
        <div className="w-20 h-20 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
          {propertyImage ? (
            <img src={propertyImage} alt={propertyName} className="w-full h-full object-cover" />
          ) : (
            <Building2 className="w-7 h-7 text-slate-400" />
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">{propertyName}</h3>
            <BookingStatusBadge status={booking?.status} />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
              <User className="w-3.5 h-3.5 text-indigo-600" />
              <span>{seekerName}</span>
            </span>
            {seeker.phone && (
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Phone className="w-3.5 h-3.5" />
                <span>{seeker.phone}</span>
              </span>
            )}
            {seeker.email && (
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Mail className="w-3.5 h-3.5" />
                <span>{seeker.email}</span>
              </span>
            )}
          </div>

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
              <span>Submitted: {formatDate(booking?.createdAt)}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap lg:flex-col items-center lg:items-end justify-end gap-2 flex-shrink-0">
        <button
          type="button"
          onClick={() => onViewDetails?.(booking)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Details</span>
        </button>

        {isPending && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => onConfirm?.(booking)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Confirm</span>
            </button>
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => onReject?.(booking)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold disabled:opacity-50 transition-colors"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Reject</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default OwnerRequestCard;
