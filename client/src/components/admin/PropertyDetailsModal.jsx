import React from 'react';
import { X, MapPin, User, IndianRupee, CheckCircle2, XCircle } from 'lucide-react';

export const PropertyDetailsModal = ({
  property,
  onClose,
  onApprove,
  onReject,
  isModerating,
}) => {
  if (!property) return null;

  const name = property.name || property.title || 'Property Details';
  const address = [property.address, property.city].filter(Boolean).join(', ');
  const owner =
    property.ownerId && typeof property.ownerId === 'object' ? property.ownerId : null;
  const images = Array.isArray(property.images) ? property.images : [];
  const rent = property.rent ?? property.price;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="property-details-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <h2 id="property-details-modal-title" className="text-base font-bold text-slate-900">
            {name}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          {images.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {images.slice(0, 4).map((src, idx) => (
                <img
                  key={idx}
                  src={src}
                  alt={`${name} ${idx + 1}`}
                  className="w-full h-28 object-cover rounded-xl border border-slate-200"
                />
              ))}
            </div>
          )}

          {address && (
            <p className="text-slate-600 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-slate-400" />
              <span>{address}</span>
            </p>
          )}

          {rent !== undefined && (
            <p className="font-semibold text-indigo-600 flex items-center gap-1">
              <IndianRupee className="w-4 h-4" />
              <span>{rent} / month</span>
            </p>
          )}

          {owner && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-indigo-600" />
                <span>Owner: {owner.name || 'N/A'}</span>
              </p>
              {owner.email && <p className="text-slate-500">Email: {owner.email}</p>}
              {owner.phone && <p className="text-slate-500">Phone: {owner.phone}</p>}
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={isModerating}
              onClick={() => onReject?.(property)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold disabled:opacity-50"
            >
              <XCircle className="w-4 h-4" />
              <span>Reject</span>
            </button>
            <button
              type="button"
              disabled={isModerating}
              onClick={() => onApprove?.(property)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Approve</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PropertyDetailsModal;
