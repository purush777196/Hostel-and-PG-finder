import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Building2,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  User,
  Users,
  X,
  ChevronDown,
  MapPin,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { APP_CONFIG } from '../utils/constants';

const ROLE_LABELS = {
  student: 'Student Resident',
  owner: 'PG Owner / Warden',
  admin: 'Admin / Moderator',
};

const ROLE_ICONS = {
  student: Users,
  owner: Building2,
  admin: Shield,
};

const ROLE_DASHBOARDS = {
  student: '/dashboard/student',
  owner: '/dashboard/owner',
  admin: '/dashboard/admin',
};

export const Navbar = () => {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const handleLogout = async () => {
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
    await logout();
    navigate('/login');
  };

  const getDashboardPath = (role) => ROLE_DASHBOARDS[role] || '/dashboard/student';

  const currentRoleIcon = user ? ROLE_ICONS[user.role] : null;
  const currentRoleLabel = user ? ROLE_LABELS[user.role] : '';

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo - links to /explore for public PG discovery */}
          <Link to="/explore" className="flex items-center space-x-3" aria-label="Go to PG Explorer">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-100">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="hidden sm:block">
              <span className="font-bold text-base sm:text-lg text-slate-900 tracking-tight">
                {APP_CONFIG.name}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-4" aria-label="Main navigation">
            {/* Explore PGs - public page */}
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-colors"
            >
              <MapPin className="w-4 h-4" />
              <span>Explore PGs</span>
            </Link>

            {loading ? (
              <span className="text-xs text-slate-400 px-3">Loading...</span>
            ) : user ? (
              <>
                {/* User Menu Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    aria-expanded={userMenuOpen}
                    aria-haspopup="true"
                  >
                    <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center">
                      <currentRoleIcon className="w-4 h-4 text-indigo-600" />
                    </div>
                    <span className="hidden sm:inline-block">{user.name?.split(' ')[0] || 'User'}</span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {userMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-50 animate-in fade-in-0 zoom-in-95">
                      <div className="px-4 py-3 border-b border-slate-100">
                        <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                        <p className="text-xs text-slate-500 capitalize">{currentRoleLabel}</p>
                      </div>
                      <Link
                        to={getDashboardPath(user.role)}
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 text-left text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
                      >
                        <LayoutDashboard className="w-4 h-4" />
                        <span>My Dashboard</span>
                      </Link>
                      <Link
                        to="/profile"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <User className="w-4 h-4" />
                        <span>Profile</span>
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Logout</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                {/* Login / Register buttons when logged out */}
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  <User className="w-4 h-4" />
                  <span>Login</span>
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-colors"
                >
                  <Users className="w-4 h-4" />
                  <span>Register</span>
                </Link>
              </>
            )}
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-slate-200 animate-in slide-in-from-top-2">
            <div className="space-y-3">
              {/* Explore PGs in Mobile */}
              <Link
                to="/explore"
                onClick={() => setMobileMenuOpen(false)}
                className="block flex items-center gap-3 px-4 py-3 text-base font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition-colors"
              >
                <MapPin className="w-5 h-5" />
                <span>Explore PGs</span>
              </Link>

              {loading ? (
                <p className="px-4 py-2 text-xs text-slate-400">Loading...</p>
              ) : user ? (
                <>
                  {/* User Info in Mobile */}
                  <div className="px-4 py-3 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                        <currentRoleIcon className="w-5 h-5 text-indigo-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-900 truncate">{user.name}</p>
                        <p className="text-xs text-slate-500 capitalize">{currentRoleLabel}</p>
                      </div>
                    </div>
                  </div>

                  {/* Dashboard Link in Mobile */}
                  <Link
                    to={getDashboardPath(user.role)}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block w-full flex items-center gap-3 px-4 py-3 text-base font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors"
                  >
                    <LayoutDashboard className="w-5 h-5" />
                    <span>My Dashboard</span>
                  </Link>

                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block w-full flex items-center gap-3 px-4 py-3 text-base font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition-colors"
                  >
                    <User className="w-5 h-5" />
                    <span>Profile</span>
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 text-base font-medium text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                  >
                    <LogOut className="w-5 h-5" />
                    <span>Logout</span>
                  </button>
                </>
              ) : (
                <div className="flex flex-col space-y-2 pt-1">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-200 text-base font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <User className="w-5 h-5" />
                    <span>Login</span>
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-indigo-600 text-base font-semibold text-white hover:bg-indigo-700"
                  >
                    <Users className="w-5 h-5" />
                    <span>Register</span>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;