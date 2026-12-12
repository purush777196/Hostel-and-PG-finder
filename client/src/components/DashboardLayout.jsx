import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Building2,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Shield,
  User,
  Users,
  Wrench,
  Bell,
  FileText,
  CreditCard,
  BedDouble,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const STUDENT_NAV = [
  { to: '/dashboard/student', label: 'Overview', icon: LayoutDashboard },
  { to: '/dashboard/student?section=bills', label: 'Rent & bills', icon: CreditCard },
  { to: '/dashboard/student?section=daily', label: 'Mess & laundry', icon: CalendarCheck },
  { to: '/dashboard/student?section=amenities', label: 'Wi-Fi & add-ons', icon: Building2 },
  { to: '/dashboard/student?section=safety', label: 'Requests & safety', icon: Wrench },
  { to: '/profile', label: 'Profile', icon: User },
];

const OWNER_NAV = [
  { to: '/dashboard/owner', label: 'Overview', icon: LayoutDashboard },
  { to: '/dashboard/owner?section=properties', label: 'Properties & rooms', icon: Building2 },
  { to: '/dashboard/owner?section=leases', label: 'Leases & invoices', icon: CreditCard },
  { to: '/dashboard/owner?section=desk', label: 'Front desk', icon: Bell },
  { to: '/dashboard/owner?section=inspections', label: 'Inspections & move-out', icon: FileText },
  { to: '/dashboard/owner?section=facilities', label: 'Maintenance & facilities', icon: Wrench },
  { to: '/profile', label: 'Profile', icon: User },
];

const ADMIN_NAV = [
  { to: '/dashboard/admin', label: 'Overview', icon: LayoutDashboard },
  { to: '/dashboard/admin/properties', label: 'Properties', icon: Building2 },
  { to: '/dashboard/admin/users', label: 'Users', icon: Users },
  { to: '/dashboard/admin/reviews', label: 'Reviews', icon: FileText },
  { to: '/dashboard/admin/analytics', label: 'Analytics', icon: ShieldCheck },
  { to: '/dashboard/admin/settings', label: 'Settings', icon: Settings },
];

const ROLE_CONFIG = {
  student: {
    label: 'Student Dashboard',
    nav: STUDENT_NAV,
    color: 'bg-sky-50 text-sky-700 border-sky-200',
    icon: Users,
    iconBg: 'bg-sky-100 text-sky-600',
  },
  owner: {
    label: 'Owner Dashboard',
    nav: OWNER_NAV,
    color: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Building2,
    iconBg: 'bg-amber-100 text-amber-600',
  },
  admin: {
    label: 'Admin Dashboard',
    nav: ADMIN_NAV,
    color: 'bg-violet-50 text-violet-700 border-violet-200',
    icon: Shield,
    iconBg: 'bg-violet-100 text-violet-600',
  },
};

export const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const config = user ? ROLE_CONFIG[user.role] : ROLE_CONFIG.student;
  const RoleIcon = config.icon;
  const navItems = config.nav;

  const handleLogout = async () => {
    setSidebarOpen(false);
    await logout();
    navigate('/login');
  };

  const isActive = (path) => {
    if (path.includes('?section=')) return `${location.pathname}${location.search}`.includes(path.split('?')[1]);
    if (path === '/dashboard/student' || path === '/dashboard/owner' || path === '/dashboard/admin') {
      return location.pathname === path && !location.search;
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-white border-r border-slate-200 transition-all duration-300 md:relative ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
        aria-label="Dashboard navigation"
      >
        {/* Sidebar Header */}
        <div className={`flex items-center justify-between h-16 px-4 border-b border-slate-200 ${sidebarCollapsed ? 'justify-center' : ''}`}>
          {!sidebarCollapsed && (
            <Link to={config.nav[0].to} className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl ${config.iconBg} flex items-center justify-center`}>
                <RoleIcon className="w-5 h-5" />
              </div>
              <span className="font-bold text-lg text-slate-900 truncate">{APP_CONFIG.name}</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className={`p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors ${
              sidebarCollapsed ? 'ml-auto' : 'md:hidden'
            }`}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!sidebarCollapsed}
          >
            {sidebarCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </button>
          {sidebarCollapsed && (
            <Link to={config.nav[0].to} className="md:hidden" aria-label="Go to dashboard">
              <div className={`w-10 h-10 rounded-xl ${config.iconBg} flex items-center justify-center mx-auto`}>
                <RoleIcon className="w-5 h-5" />
              </div>
            </Link>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 space-y-1 px-3" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? `${config.color} shadow-sm`
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                } ${sidebarCollapsed ? 'justify-center' : ''}`}
                aria-current={active ? 'page' : undefined}
                title={sidebarCollapsed ? item.label : undefined}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer - User Info & Logout */}
        {!sidebarCollapsed && user && (
          <div className="p-3 border-t border-slate-200">
            <div className="flex items-center gap-3 px-2 py-2">
              <div className={`w-8 h-8 rounded-lg ${config.iconBg} flex items-center justify-center flex-shrink-0`}>
                <RoleIcon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">{user.name}</p>
                <p className="text-xs text-slate-500 truncate capitalize">{config.label.replace(' Dashboard', '')}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <div className={`md:pl-64 transition-all duration-300 ${sidebarCollapsed ? 'md:pl-20' : ''}`}>
        {/* Top Header Banner */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  className="md:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  aria-label="Open navigation menu"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <div>
                  <span className={`inline-block text-xs font-semibold uppercase tracking-wider ${config.color} px-2.5 py-0.5 rounded-full`}>
                    {config.label}
                  </span>
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">{config.label}</h1>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors relative"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  <span className="absolute top-1 right-1 w-3 h-3 bg-red-500 rounded-full" />
                </button>
                <Link
                  to="/profile"
                  className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                  aria-label="Profile"
                >
                  <User className="w-5 h-5" />
                </Link>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
