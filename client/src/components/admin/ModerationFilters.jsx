import React from 'react';
import { Search } from 'lucide-react';

export const ModerationFilters = ({ searchQuery, onSearchChange, sortOrder, onSortChange }) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="relative flex-1 max-w-sm">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search property or city..."
          aria-label="Search pending properties"
          className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <select
        value={sortOrder}
        onChange={(e) => onSortChange(e.target.value)}
        aria-label="Sort pending properties"
        className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <option value="-createdAt">Newest First</option>
        <option value="createdAt">Oldest First</option>
      </select>
    </div>
  );
};

export default ModerationFilters;
