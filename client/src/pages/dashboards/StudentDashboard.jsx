import React from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import {
  CreditCard,
  CalendarCheck,
  Wrench,
  BedDouble,
  ShieldCheck,
  TrendingUp,
  Clock,
  AlertCircle,
  CheckCircle2,
  User,
} from 'lucide-react';

const quickStats = [
  { label: 'Active Bookings', value: '2', icon: CalendarCheck, color: 'bg-sky-50 text-sky-600' },
  { label: 'Pending Payments', value: '₹12,500', icon: CreditCard, color: 'bg-amber-50 text-amber-600' },
  { label: 'Open Tickets', value: '1', icon: Wrench, color: 'bg-rose-50 text-rose-600' },
  { label: 'Bed Available', value: 'A-101', icon: BedDouble, color: 'bg-emerald-50 text-emerald-600' },
];

const recentActivity = [
  { id: 1, type: 'booking', title: 'Booking Confirmed', desc: 'PG Sunshine - Room A-101 (Single)', time: '2 hours ago', status: 'confirmed' },
  { id: 2, type: 'payment', title: 'Payment Due', desc: 'Monthly Rent - ₹12,500', time: '1 day ago', status: 'pending' },
  { id: 3, type: 'maintenance', title: 'Maintenance Request', desc: 'AC not cooling in Room A-101', time: '3 days ago', status: 'in_progress' },
  { id: 4, type: 'booking', title: 'Viewing Scheduled', desc: 'PG Green Valley - Room B-205', time: '5 days ago', status: 'scheduled' },
];

const announcements = [
  { id: 1, title: 'Water Supply Maintenance', desc: 'Scheduled water supply maintenance on Sunday 10AM-2PM', priority: 'high', date: 'Dec 10, 2024' },
  { id: 2, title: 'New Common Room Open', desc: 'The renovated common room on 2nd floor is now open for all residents', priority: 'normal', date: 'Dec 8, 2024' },
  { id: 3, title: 'Mess Menu Updated', desc: 'New winter menu available from Monday', priority: 'low', date: 'Dec 5, 2024' },
];

const StatCard = ({ label, value, icon: Icon, color }) => (
  <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
      </div>
      <div className={`p-3 rounded-xl ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  </div>
);

const ActivityItem = ({ item }) => {
  const statusConfig = {
    confirmed: { icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Confirmed' },
    pending: { icon: Clock, color: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Pending' },
    in_progress: { icon: Wrench, color: 'bg-sky-50 text-sky-700 border-sky-200', label: 'In Progress' },
    scheduled: { icon: CalendarCheck, color: 'bg-violet-50 text-violet-700 border-violet-200', label: 'Scheduled' },
  };
  const config = statusConfig[item.status] || statusConfig.pending;
  const StatusIcon = config.icon;

  const getTypeIcon = (type) => {
    const icons = {
      booking: CalendarCheck,
      payment: CreditCard,
      maintenance: Wrench,
    };
    return icons[type] || CalendarCheck;
  };
  const TypeIcon = getTypeIcon(item.type);

  return (
    <div className="flex items-start gap-4 p-4 rounded-xl bg-white border border-slate-200 hover:border-slate-300 transition-colors">
      <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0">
        <TypeIcon className="w-5 h-5 text-slate-500" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-slate-900 truncate">{item.title}</h4>
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${config.color}`}>
            <StatusIcon className="w-3 h-3" />
            {config.label}
          </span>
        </div>
        <p className="text-xs text-slate-500 mt-0.5 truncate">{item.desc}</p>
        <p className="text-[10px] text-slate-400 mt-1">{item.time}</p>
      </div>
    </div>
  );
};

const AnnouncementCard = ({ item }) => {
  const priorityConfig = {
    high: { color: 'bg-rose-50 text-rose-700 border-rose-200', icon: AlertCircle },
    normal: { color: 'bg-sky-50 text-sky-700 border-sky-200', icon: ShieldCheck },
    low: { color: 'bg-slate-50 text-slate-700 border-slate-200', icon: CheckCircle2 },
  };
  const config = priorityConfig[item.priority] || priorityConfig.normal;
  const PriorityIcon = config.icon;

  return (
    <div className="p-4 rounded-xl bg-white border border-slate-200">
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-lg ${config.color}`}>
          <PriorityIcon className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-slate-900">{item.title}</h4>
            <span className="text-[10px] text-slate-400 whitespace-nowrap">{item.date}</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">{item.desc}</p>
        </div>
      </div>
    </div>
  );
};

export const StudentDashboard = () => {
  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="bg-gradient-to-r from-sky-600 to-indigo-600 rounded-2xl p-6 sm:p-8 text-white">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold">Welcome back!</h2>
              <p className="text-sky-100 mt-1">Here's what's happening with your stay today.</p>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/20 text-sm font-medium backdrop-blur">
              <ShieldCheck className="w-4 h-4" />
              <span>Your stay is active</span>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-slate-900">Quick Overview</h3>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {quickStats.map((stat) => (
              <StatCard key={stat.label} {...stat} />
            ))}
          </div>
        </section>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Activity */}
          <section className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Recent Activity</h3>
              <a href="#" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">View all</a>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              {recentActivity.map((item) => (
                <ActivityItem key={item.id} item={item} />
              ))}
            </div>
          </section>

          {/* Announcements */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Announcements</h3>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              {announcements.map((item) => (
                <AnnouncementCard key={item.id} item={item} />
              ))}
            </div>
          </section>
        </div>

        {/* Quick Actions */}
        <section>
          <h3 className="text-lg font-bold text-slate-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <a href="/dashboard/student/bookings" className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-sky-300 hover:shadow-md transition-all flex flex-col items-center gap-3">
              <div className="p-3 rounded-xl bg-sky-50 text-sky-600">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium text-slate-700 text-center">My Bookings</span>
            </a>
            <a href="/dashboard/student/payments" className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-amber-300 hover:shadow-md transition-all flex flex-col items-center gap-3">
              <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
                <CreditCard className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium text-slate-700 text-center">Payments</span>
            </a>
            <a href="/dashboard/student/maintenance" className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-rose-300 hover:shadow-md transition-all flex flex-col items-center gap-3">
              <div className="p-3 rounded-xl bg-rose-50 text-rose-600">
                <Wrench className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium text-slate-700 text-center">Maintenance</span>
            </a>
            <a href="/dashboard/student/profile" className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-indigo-300 hover:shadow-md transition-all flex flex-col items-center gap-3">
              <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
                <User className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium text-slate-700 text-center">Profile</span>
            </a>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
};

export default StudentDashboard;