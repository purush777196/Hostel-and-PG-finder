import React from 'react';
import { RefreshCw } from 'lucide-react';

export const AdminHeader = ({ onRefresh, loading }) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
          Platform Administration
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Review pending Hostel &amp; PG listings and monitor platform activity.
        </p>
      </div>
      <button
        type="button"
        onClick={onRefresh}
        disabled={loading}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-50 self-start sm:self-auto"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        <span>Refresh Data</span>
      </button>
    </div>
  );
};

export default AdminHeader;
