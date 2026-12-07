import React from 'react';
import { ShieldCheck, LayoutDashboard, ClipboardCheck } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
  { id: 'moderation', label: 'Pending Moderation', icon: ClipboardCheck },
];

export const AdminSidebar = ({ activeSection, onSelectSection }) => {
  return (
    <aside className="w-full lg:w-64 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm h-fit">
      <div className="flex items-center gap-2.5 px-2 pb-4 border-b border-slate-100">
        <div className="p-2 rounded-xl bg-indigo-600 text-white">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <p className="text-sm font-bold text-slate-900">Admin Panel</p>
          <p className="text-[11px] text-slate-500">Moderation &amp; Stats</p>
        </div>
      </div>

      <nav className="mt-4 space-y-1" aria-label="Admin navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection?.(item.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
};

export default AdminSidebar;
