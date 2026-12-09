import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export const AdminEmptyState = ({ message = 'All caught up! No pending properties to moderate.' }) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
      <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
        <CheckCircle2 className="w-6 h-6" />
      </div>
      <h3 className="text-sm font-bold text-slate-900">No Pending Listings</h3>
      <p className="text-xs text-slate-500">{message}</p>
    </div>
  );
};

export default AdminEmptyState;
