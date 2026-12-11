import React from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import {
  Building2,
  Users,
  Star,
  BarChart3,
  Settings,
  Shield,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Clock,
  Eye,
  Edit,
  MoreHorizontal,
  MapPin,
  UserCheck,
  UserX,
  Plus,
} from 'lucide-react';

const adminStats = [
  { label: 'Total Properties', value: '142', icon: Building2, color: 'bg-indigo-50 text-indigo-600', trend: '+12 this month' },
  { label: 'Active Users', value: '3,847', icon: Users, color: 'bg-sky-50 text-sky-600', trend: '+234 this month' },
  { label: 'Pending Approvals', value: '23', icon: Shield, color: 'bg-amber-50 text-amber-600', trend: 'Requires review' },
  { label: 'Avg. Rating', value: '4.3', icon: Star, color: 'bg-emerald-50 text-emerald-600', trend: '+0.1 vs last month' },
];

const pendingProperties = [
  { id: 1, name: 'Metro Heights PG', owner: 'Rajesh Kumar', location: 'BTM Layout, Bangalore', type: 'Boys', beds: 30, submitted: 'Dec 10, 2024', status: 'pending' },
  { id: 2, name: 'Lakeview Hostel', owner: 'Priya Nair', location: 'Marathahalli, Bangalore', type: 'Girls', beds: 25, submitted: 'Dec 11, 2024', status: 'pending' },
  { id: 3, name: 'Tech Park Residency', owner: 'Amit Singh', location: 'Electronic City, Bangalore', type: 'Co-ed', beds: 40, submitted: 'Dec 9, 2024', status: 'under_review' },
];

const recentUsers = [
  { id: 1, name: 'Ananya Desai', email: 'ananya.desai@email.com', role: 'student', joined: 'Dec 12, 2024', status: 'active', properties: 0 },
  { id: 2, name: 'Vikram Patel', email: 'vikram.patel@email.com', role: 'owner', joined: 'Dec 11, 2024', status: 'active', properties: 2 },
  { id: 3, name: 'Kavya Reddy', email: 'kavya.reddy@email.com', role: 'student', joined: 'Dec 10, 2024', status: 'active', properties: 0 },
  { id: 4, name: 'Sanjay Gupta', email: 'sanjay.gupta@email.com', role: 'owner', joined: 'Dec 9, 2024', status: 'pending_verification', properties: 0 },
  { id: 5, name: 'Meera Joshi', email: 'meera.joshi@email.com', role: 'student', joined: 'Dec 8, 2024', status: 'suspended', properties: 0 },
];

const reports = [
  { id: 1, property: 'Sunshine PG', reporter: 'Rahul Sharma', type: 'cleanliness', severity: 'high', date: 'Dec 11, 2024', status: 'open' },
  { id: 2, property: 'Green Valley Hostel', reporter: 'Priya Patel', type: 'noise', severity: 'medium', date: 'Dec 10, 2024', status: 'investigating' },
  { id: 3, property: 'City Center PG', reporter: 'Amit Kumar', type: 'maintenance', severity: 'high', date: 'Dec 9, 2024', status: 'resolved' },
  { id: 4, property: 'Metro Heights PG', reporter: 'Sneha Reddy', type: 'safety', severity: 'critical', date: 'Dec 8, 2024', status: 'open' },
];

const PropertyRow = ({ property }) => {
  const statusConfig = {
    pending: { color: 'bg-amber-50 text-amber-700 border-amber-200', icon: Clock, label: 'Pending' },
    under_review: { color: 'bg-sky-50 text-sky-700 border-sky-200', icon: AlertCircle, label: 'Under Review' },
    approved: { color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2, label: 'Approved' },
    rejected: { color: 'bg-rose-50 text-rose-700 border-rose-200', icon: XCircle, label: 'Rejected' },
  };
  const config = statusConfig[property.status] || statusConfig.pending;
  const StatusIcon = config.icon;

  return (
    <tr className="border-t border-slate-100 hover:bg-slate-50">
      <td className="py-3 px-4">
        <div className="font-medium text-slate-900">{property.name}</div>
        <div className="text-xs text-slate-500 flex items-center gap-1">
          <MapPin className="w-3 h-3" />
          {property.location}
        </div>
      </td>
      <td className="py-3 px-4 text-sm text-slate-700">{property.owner}</td>
      <td className="py-3 px-4 text-xs text-slate-500 capitalize">{property.type}</td>
      <td className="py-3 px-4 text-sm text-slate-700">{property.beds}</td>
      <td className="py-3 px-4 text-xs text-slate-500">{property.submitted}</td>
      <td className="py-3 px-4">
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${config.color}`}>
          <StatusIcon className="w-3 h-3" />
          {config.label}
        </span>
      </td>
      <td className="py-3 px-4">
        <div className="flex items-center gap-1">
          <button className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100" aria-label="View property">
            <Eye className="w-4 h-4" />
          </button>
          <button className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50" aria-label="Approve">
            <CheckCircle2 className="w-4 h-4" />
          </button>
          <button className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50" aria-label="Reject">
            <XCircle className="w-4 h-4" />
          </button>
        </div>
      </td>
    </tr>
  );
};

const UserRow = ({ user }) => {
  const roleConfig = {
    student: { color: 'bg-sky-50 text-sky-700', icon: UserCheck },
    owner: { color: 'bg-amber-50 text-amber-700', icon: Building2 },
    admin: { color: 'bg-violet-50 text-violet-700', icon: Shield },
  };
  const statusConfig = {
    active: { color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: UserCheck, label: 'Active' },
    pending_verification: { color: 'bg-amber-50 text-amber-700 border-amber-200', icon: Clock, label: 'Pending' },
    suspended: { color: 'bg-rose-50 text-rose-700 border-rose-200', icon: UserX, label: 'Suspended' },
  };
  const role = roleConfig[user.role] || roleConfig.student;
  const config = statusConfig[user.status] || statusConfig.active;
  const RoleIcon = role.icon;
  const StatusIcon = config.icon;

  return (
    <tr className="border-t border-slate-100 hover:bg-slate-50">
      <td className="py-3 px-4">
        <div className="flex items-center gap-2">
          <span className={`p-1.5 rounded-lg ${role.color}`}>
            <RoleIcon className="w-4 h-4" />
          </span>
          <div>
            <div className="font-medium text-slate-900">{user.name}</div>
            <div className="text-xs text-slate-500">{user.email}</div>
          </div>
        </div>
      </td>
      <td className="py-3 px-4 text-xs text-slate-500 capitalize">{user.role}</td>
      <td className="py-3 px-4 text-xs text-slate-500">{user.joined}</td>
      <td className="py-3 px-4">
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${config.color}`}>
          <StatusIcon className="w-3 h-3" />
          {config.label}
        </span>
      </td>
      <td className="py-3 px-4 text-sm text-slate-700">{user.properties}</td>
      <td className="py-3 px-4">
        <div className="flex items-center gap-1">
          <button className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100" aria-label="View user">
            <Eye className="w-4 h-4" />
          </button>
          <button className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100" aria-label="Edit user">
            <Edit className="w-4 h-4" />
          </button>
          <button className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100" aria-label="More actions">
            <MoreHorizontal className="w-4 h-4" />
          </button>
        </div>
      </td>
    </tr>
  );
};

const ReportRow = ({ report }) => {
  const severityConfig = {
    low: { color: 'bg-slate-100 text-slate-700' },
    medium: { color: 'bg-amber-50 text-amber-700' },
    high: { color: 'bg-orange-50 text-orange-700' },
    critical: { color: 'bg-rose-50 text-rose-700' },
  };
  const statusConfig = {
    open: { color: 'bg-sky-50 text-sky-700 border-sky-200', icon: AlertCircle, label: 'Open' },
    investigating: { color: 'bg-amber-50 text-amber-700 border-amber-200', icon: Clock, label: 'Investigating' },
    resolved: { color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2, label: 'Resolved' },
    dismissed: { color: 'bg-slate-100 text-slate-700 border-slate-200', icon: XCircle, label: 'Dismissed' },
  };
  const severity = severityConfig[report.severity] || severityConfig.low;
  const config = statusConfig[report.status] || statusConfig.open;
  const StatusIcon = config.icon;

  return (
    <tr className="border-t border-slate-100 hover:bg-slate-50">
      <td className="py-3 px-4">
        <div className="font-medium text-slate-900">{report.property}</div>
        <div className="text-xs text-slate-500">Reported by: {report.reporter}</div>
      </td>
      <td className="py-3 px-4 text-xs text-slate-500 capitalize">{report.type}</td>
      <td className="py-3 px-4">
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${severity.color}`}>
          {report.severity.charAt(0).toUpperCase() + report.severity.slice(1)}
        </span>
      </td>
      <td className="py-3 px-4 text-xs text-slate-500">{report.date}</td>
      <td className="py-3 px-4">
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${config.color}`}>
          <StatusIcon className="w-3 h-3" />
          {config.label}
        </span>
      </td>
      <td className="py-3 px-4">
        <button className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100" aria-label="View report">
          <Eye className="w-4 h-4" />
        </button>
      </td>
    </tr>
  );
};

const ActionCard = ({ title, description, icon: Icon, color, href, badge }) => (
  <a href={href} className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-indigo-300 hover:shadow-md transition-all flex flex-col gap-3">
    <div className="flex items-center justify-between">
      <div className={`p-3 rounded-xl ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      {badge && <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700">{badge}</span>}
    </div>
    <div>
      <h4 className="font-semibold text-slate-900">{title}</h4>
      <p className="text-xs text-slate-500 mt-0.5">{description}</p>
    </div>
  </a>
);

export const AdminDashboard = () => {
  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="bg-gradient-to-r from-violet-600 to-purple-600 rounded-2xl p-6 sm:p-8 text-white">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold">Admin Dashboard</h2>
            <p className="text-violet-100 mt-1">Platform oversight, moderation, and analytics.</p>
          </div>
        </div>

        {/* Quick Stats */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-slate-900">Platform Overview</h3>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {adminStats.map((stat) => (
              <div key={stat.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{stat.value}</p>
                    <p className="text-xs text-emerald-600 mt-1">{stat.trend}</p>
                  </div>
                  <div className={`p-3 rounded-xl ${stat.color}`}>
                    <stat.icon className="w-5 h-5" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Main Content - 3 columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Pending Properties */}
          <section className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Pending Property Approvals</h3>
              <a href="/dashboard/admin/properties" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">View all ({pendingProperties.length})</a>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Property</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Owner</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Type</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Beds</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Submitted</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                      <th className="text-right py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingProperties.map((property) => (
                      <PropertyRow key={property.id} property={property} />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Quick Actions Panel */}
          <section>
            <h3 className="text-lg font-bold text-slate-900 mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <ActionCard
                title="Approve Properties"
                description="Review and approve pending listings"
                icon={Shield}
                color="bg-amber-50 text-amber-600"
                href="/dashboard/admin/properties"
                badge="23 pending"
              />
              <ActionCard
                title="Manage Users"
                description="View, verify, or suspend accounts"
                icon={Users}
                color="bg-sky-50 text-sky-600"
                href="/dashboard/admin/users"
              />
              <ActionCard
                title="Reports & Violations"
                description="Handle safety and quality reports"
                icon={AlertCircle}
                color="bg-rose-50 text-rose-600"
                href="/dashboard/admin/reports"
                badge="4 open"
              />
              <ActionCard
                title="Analytics Dashboard"
                description="Platform metrics and insights"
                icon={BarChart3}
                color="bg-emerald-50 text-emerald-600"
                href="/dashboard/admin/analytics"
              />
              <ActionCard
                title="Platform Settings"
                description="Configure global settings"
                icon={Settings}
                color="bg-violet-50 text-violet-600"
                href="/dashboard/admin/settings"
              />
            </div>
          </section>
        </div>

        {/* Bottom Row - Users and Reports */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Users */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Recent User Registrations</h3>
              <a href="/dashboard/admin/users" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">View all</a>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">User</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Role</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Joined</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Properties</th>
                      <th className="text-right py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentUsers.map((user) => (
                      <UserRow key={user.id} user={user} />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Reports */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Recent Reports</h3>
              <a href="/dashboard/admin/reports" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">View all</a>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Property / Reporter</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Type</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Severity</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Date</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                      <th className="text-right py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((report) => (
                      <ReportRow key={report.id} report={report} />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;