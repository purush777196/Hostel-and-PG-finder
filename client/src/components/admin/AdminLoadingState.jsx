import React from 'react';

export const AdminLoadingState = () => {
  return (
    <div className="space-y-4" aria-label="Loading admin data">
      {[1, 2, 3].map((n) => (
        <div key={n} className="bg-white rounded-2xl border border-slate-200 p-5 animate-pulse flex gap-4">
          <div className="w-20 h-20 rounded-xl bg-slate-200" />
          <div className="flex-1 space-y-2.5 py-1">
            <div className="h-4 bg-slate-200 rounded w-1/3" />
            <div className="h-3 bg-slate-100 rounded w-1/2" />
            <div className="h-3 bg-slate-100 rounded w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
};

export default AdminLoadingState;
