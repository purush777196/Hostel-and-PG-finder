import React from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import {
  Building2,
  BedDouble,
  CalendarCheck,
  CreditCard,
  Wrench,
  TrendingUp,
  Plus,
  Users,
  Clock,
  CheckCircle2,
  AlertCircle,
  Eye,
  Edit,
  MapPin,
} from 'lucide-react';

const ownerStats = [
  { label: 'Total Properties', value: '3', icon: Building2, color: 'bg-indigo-50 text-indigo-600', trend: '+1 this month' },
  { label: 'Total Beds', value: '48', icon: BedDouble, color: 'bg-slate-100 text-slate-600', trend: '+5 this month' },
  { label: 'Occupancy Rate', value: '87%', icon: TrendingUp, color: 'bg-emerald-50 text-emerald-600', trend: '+3% vs last month' },
  { label: 'Monthly Revenue', value: '₹4.2L', icon: CreditCard, color: 'bg-amber-50 text-amber-600', trend: '+12% vs last month' },
];

const recentBookings = [
  { id: 1, property: 'Sunshine PG', room: 'A-101 (Single)', tenant: 'Rahul Sharma', checkIn: 'Dec 15, 2024', status: 'confirmed', amount: '₹15,000' },
  { id: 2, property: 'Green Valley Hostel', room: 'B-205 (Double)', tenant: 'Priya Patel', checkIn: 'Dec 20, 2024', status: 'pending', amount: '₹12,000' },
  { id: 3, property: 'Sunshine PG', room: 'A-103 (Triple)', tenant: 'Amit Kumar', checkIn: 'Dec 10, 2024', status: 'confirmed', amount: '₹10,000' },
  { id: 4, property: 'City Center PG', room: 'C-301 (Single)', tenant: 'Sneha Reddy', checkIn: 'Jan 5, 2025', status: 'enquiry', amount: '₹18,000' },
];

const properties = [
  { id: 1, name: 'Sunshine PG', location: 'Koramangala, Bangalore', type: 'Boys', beds: 20, occupied: 18, revenue: '₹2.7L/mo', status: 'approved' },
  { id: 2, name: 'Green Valley Hostel', location: 'Whitefield, Bangalore', type: 'Girls', beds: 15, occupied: 12, revenue: '₹1.5L/mo', status: 'approved' },
  { id: 3, name: 'City Center PG', location: 'MG Road, Bangalore', type: 'Co-ed', beds: 13, occupied: 10, revenue: '₹1.1L/mo', status: 'pending' },
];

const StatCard = ({ label, value, icon: Icon, color, trend }) => (
  <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
        <p className="text-xs text-emerald-600 mt-1">{trend}</p>
      </div>
      <div className={`p-3 rounded-xl ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  </div>
);

const BookingRow = ({ booking }) => {
  const statusConfig = {
    confirmed: { color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
    pending: { color: 'bg-amber-50 text-amber-700 border-amber-200', icon: Clock },
    enquiry: { color: 'bg-sky-50 text-sky-700 border-sky-200', icon: AlertCircle },
  };
  const config = statusConfig[booking.status] || statusConfig.pending;
  const StatusIcon = config.icon;

  return (
    <tr className="border-t border-slate-100 hover:bg-slate-50">
      <td className="py-3 px-4">
        <div className="font-medium text-slate-900">{booking.property}</div>
        <div className="text-xs text-slate-500">{booking.room}</div>
      </td>
      <td className="py-3 px-4 text-sm text-slate-700">{booking.tenant}</td>
      <td className="py-3 px-4 text-xs text-slate-500">{booking.checkIn}</td>
      <td className="py-3 px-4">
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${config.color}`}>
          <StatusIcon className="w-3 h-3" />
          {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
        </span>
      </td>
      <td className="py-3 px-4 font-medium text-slate-900">{booking.amount}</td>
      <td className="py-3 px-4">
        <div className="flex items-center gap-1">
          <button className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100" aria-label="View details">
            <Eye className="w-4 h-4" />
          </button>
          <button className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100" aria-label="Edit booking">
            <Edit className="w-4 h-4" />
          </button>
        </div>
      </td>
    </tr>
  );
};

const PropertyCard = ({ property }) => {
  const statusConfig = {
    approved: { color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2, label: 'Approved' },
    pending: { color: 'bg-amber-50 text-amber-700 border-amber-200', icon: Clock, label: 'Pending Review' },
  };
  const config = statusConfig[property.status] || statusConfig.pending;
  const StatusIcon = config.icon;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-slate-300 hover:shadow-md transition-all">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h4 className="font-semibold text-slate-900">{property.name}</h4>
          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
            <MapPin className="w-3 h-3" /> {property.location}
          </p>
        </div>
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${config.color} whitespace-nowrap`}>
          <StatusIcon className="w-3 h-3" />
          {config.label}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-4 text-center mb-4">
        <div className="p-3 rounded-xl bg-slate-50">
          <p className="text-2xl font-bold text-slate-900">{property.beds}</p>
          <p className="text-xs text-slate-500">Total Beds</p>
        </div>
        <div className="p-3 rounded-xl bg-sky-50">
          <p className="text-2xl font-bold text-sky-700">{property.occupied}</p>
          <p className="text-xs text-slate-500">Occupied</p>
        </div>
        <div className="p-3 rounded-xl bg-amber-50">
          <p className="text-2xl font-bold text-amber-700">{property.revenue}</p>
          <p className="text-xs text-slate-500">Monthly Revenue</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button className="flex-1 px-3 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors">
          <Edit className="w-4 h-4 mr-1 inline" /> Edit
        </button>
        <button className="px-3 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors">
          <Eye className="w-4 h-4 mr-1 inline" /> View
        </button>
      </div>
    </div>
  );
};

export const OwnerDashboard = () => {
  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="bg-gradient-to-r from-amber-600 to-orange-600 rounded-2xl p-6 sm:p-8 text-white">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold">Welcome back, Owner!</h2>
              <p className="text-amber-100 mt-1">Manage your properties, bookings, and revenue.</p>
            </div>
            <a href="/dashboard/owner/properties/new" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/20 text-sm font-medium hover:bg-white/30 backdrop-blur transition-colors">
              <Plus className="w-4 h-4" />
              <span>Add Property</span>
            </a>
          </div>
        </div>

        {/* Quick Stats */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-slate-900">Portfolio Overview</h3>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {ownerStats.map((stat) => (
              <StatCard key={stat.label} {...stat} />
            ))}
          </div>
        </section>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Bookings */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Recent Bookings</h3>
              <a href="/dashboard/owner/bookings" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">View all</a>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Property / Room</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Tenant</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Check-in</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Amount</th>
                      <th className="text-right py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentBookings.map((booking) => (
                      <BookingRow key={booking.id} booking={booking} />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Properties */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Your Properties</h3>
              <a href="/dashboard/owner/properties/new" className="text-sm font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" />
                Add
              </a>
            </div>
            <div className="space-y-4">
              {properties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          </section>
        </div>

        {/* Quick Actions */}
        <section>
          <h3 className="text-lg font-bold text-slate-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <a href="/dashboard/owner/properties/new" className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-indigo-300 hover:shadow-md transition-all flex flex-col items-center gap-3">
              <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
                <Plus className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium text-slate-700 text-center">Add Property</span>
            </a>
            <a href="/dashboard/owner/bookings" className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-sky-300 hover:shadow-md transition-all flex flex-col items-center gap-3">
              <div className="p-3 rounded-xl bg-sky-50 text-sky-600">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium text-slate-700 text-center">Bookings</span>
            </a>
            <a href="/dashboard/owner/maintenance" className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-rose-300 hover:shadow-md transition-all flex flex-col items-center gap-3">
              <div className="p-3 rounded-xl bg-rose-50 text-rose-600">
                <Wrench className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium text-slate-700 text-center">Maintenance</span>
            </a>
            <a href="/dashboard/owner/finances" className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-amber-300 hover:shadow-md transition-all flex flex-col items-center gap-3">
              <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
                <CreditCard className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium text-slate-700 text-center">Finances</span>
            </a>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
};

export default OwnerDashboard;