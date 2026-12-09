import React from 'react';
import { Building2, Clock, CheckCircle2, XCircle, CalendarCheck2, MessageSquare } from 'lucide-react';

export const AdminStatsCards = ({ stats }) => {
  if (!stats) return null;

  const cards = [
    stats.totalProperties !== undefined && {
      label: 'Total Properties',
      value: stats.totalProperties,
      icon: Building2,
      color: 'text-indigo-600 bg-indigo-50',
    },
    stats.pendingProperties !== undefined && {
      label: 'Pending Approval',
      value: stats.pendingProperties,
      icon: Clock,
      color: 'text-amber-600 bg-amber-50',
    },
    stats.approvedProperties !== undefined && {
      label: 'Approved Listings',
      value: stats.approvedProperties,
      icon: CheckCircle2,
      color: 'text-emerald-600 bg-emerald-50',
    },
    stats.rejectedProperties !== undefined && {
      label: 'Rejected Listings',
      value: stats.rejectedProperties,
      icon: XCircle,
      color: 'text-rose-600 bg-rose-50',
    },
    stats.totalBookings !== undefined && {
      label: 'Total Bookings',
      value: stats.totalBookings,
      icon: CalendarCheck2,
      color: 'text-sky-600 bg-sky-50',
    },
    stats.totalReviews !== undefined && {
      label: 'Total Reviews',
      value: stats.totalReviews,
      icon: MessageSquare,
      color: 'text-purple-600 bg-purple-50',
    },
  ].filter(Boolean);

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center gap-3.5"
          >
            <div className={`p-2.5 rounded-xl ${card.color}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">{card.label}</p>
              <p className="text-xl font-bold text-slate-900">{card.value}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default AdminStatsCards;
