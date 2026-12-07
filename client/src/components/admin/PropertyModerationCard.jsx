import React from 'react';
import { MapPin, Building2, Eye, CheckCircle2, XCircle, IndianRupee } from 'lucide-react';

export const PropertyModerationCard = ({
  property,
  onViewDetails,
  onApprove,
  onReject,
  isModerating,
}) => {
  const name = property?.name || property?.title || 'Untitled Property';
  const address = [property?.address, property?.city].filter(Boolean).join(', ');
  const image = Array.isArray(property?.images) ? property.images[0] : property?.image;
  const rent = property?.rent ?? property?.price;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row gap-4 justify-between">
      <div className="flex gap-3.5">
        <div className="w-16 h-16 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
          {image ? (
            <img src={image} alt={name} className="w-full h-full object-cover" />
          ) : (
            <Building2 className="w-6 h-6 text-slate-400" />
          )}
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-slate-900">{name}</h3>
          {address && (
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              <span>{address}</span>
            </p>
          )}
          {rent !== undefined && (
            <p className="text-xs font-semibold text-indigo-600 flex items-center gap-0.5">
              <IndianRupee className="w-3.5 h-3.5" />
              <span>{rent}/mo</span>
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
        <button
          type="button"
          onClick={() => onViewDetails?.(property)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>View</span>
        </button>
        <button
          type="button"
          disabled={isModerating}
          onClick={() => onApprove?.(property)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Approve</span>
        </button>
        <button
          type="button"
          disabled={isModerating}
          onClick={() => onReject?.(property)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold disabled:opacity-50"
        >
          <XCircle className="w-3.5 h-3.5" />
          <span>Reject</span>
        </button>
      </div>
    </div>
  );
};

export default PropertyModerationCard;
