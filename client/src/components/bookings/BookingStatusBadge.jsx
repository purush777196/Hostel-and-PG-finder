import React from 'react';

const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const BookingStatusBadge = ({ status }) => {
  const normalized = (status || 'pending').toLowerCase();
  const style = STATUS_STYLES[normalized] || STATUS_STYLES.pending;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${style}`}
    >
      {normalized}
    </span>
  );
};

export default BookingStatusBadge;
