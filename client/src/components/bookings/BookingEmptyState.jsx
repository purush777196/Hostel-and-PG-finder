import React from 'react';
import { CalendarX2 } from 'lucide-react';

export const BookingEmptyState = ({ hasFilters, onResetFilters }) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
      <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
        <CalendarX2 className="w-6 h-6" />
      </div>
      <h3 className="text-base font-bold text-slate-900">
        {hasFilters ? 'No matching bookings found' : 'No bookings yet'}
      </h3>
      <p className="text-xs text-slate-500 max-w-sm mx-auto">
        {hasFilters
          ? 'Try clearing your search or switching to another filter tab.'
          : 'When you schedule a property visit or reserve a bed, your requests will appear here.'}
      </p>
      {hasFilters && (
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-2 px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition-colors"
        >
          Reset Filters
        </button>
      )}
    </div>
  );
};

export default BookingEmptyState;
