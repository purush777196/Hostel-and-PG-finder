import React from 'react';
import { Building2, GitBranch, ShieldCheck, LayoutDashboard, Users, Shield, Settings, LogOut, Menu, X, ChevronDown } from 'lucide-react';
import { APP_CONFIG } from '../utils/constants';

export const Header = ({ user, userRole, onSwitchRole }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = React.useState(false);

  const roles = [
    { id: 'student', label: 'Student Resident', icon: Users, path: '/dashboard/student', description: 'Rent, meals, maintenance, parcels' },
    { id: 'owner', label: 'PG Owner / Warden', icon: Building2, path: '/dashboard/owner', description: 'Properties, transfers, facilities' },
    { id: 'admin', label: 'Admin / Moderator', icon: Shield, path: '/dashboard/admin', description: 'Verification, completeness, reviews' },
  ];

  const currentRole = roles.find(r => r.id === userRole) || roles[0];

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-100">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="hidden sm:block">
              <span className="font-bold text-lg text-slate-900 tracking-tight">
                {APP_CONFIG.name}
              </span>
              <span className="hidden sm:inline-block ml-2 text-xs font-medium px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-full border border-indigo-200">
                Demo Mode
              </span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-2">
            {/* Role Switcher Pill */}
            <div className="relative">
              <button
                onClick={() => setRoleMenuOpen(!roleMenuOpen)}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                aria-expanded={roleMenuOpen}
                aria-haspopup="true"
              >
                <currentRole.icon className="w-4 h-4 text-indigo-600" />
                <span>{currentRole.label}</span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${roleMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {roleMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-50 animate-in fade-in-0 zoom-in-95">
                  {roles.map((role) => (
                    <button
                      key={role.id}
                      onClick={() => { onSwitchRole(role.id); setRoleMenuOpen(false); }}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                        userRole === role.id
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        userRole === role.id ? 'bg-indigo-100' : 'bg-slate-100'
                      }`}>
                        <role.icon className={`w-4 h-4 ${userRole === role.id ? 'text-indigo-600' : 'text-slate-500'}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{role.label}</p>
                        <p className="text-xs text-slate-500 truncate">{role.description}</p>
                      </div>
                      {userRole === role.id && (
                        <div className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center">
                          <ShieldCheck className="w-3 h-3 text-white" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Dashboard Link */}
            <a
              href={currentRole.path}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-sm"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </a>

            {/* Git Info */}
            <div className="flex items-center space-x-2 text-xs text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
              <GitBranch className="w-3.5 h-3.5 text-indigo-600" />
              <span>Branch: <code className="font-semibold text-slate-800">feature/project-setup</code></span>
            </div>
            <a
              href={APP_CONFIG.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 text-xs font-semibold px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition-colors shadow-sm"
            >
              <span>GitHub Repo</span>
            </a>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center space-x-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div id="mobile-menu" className="md:hidden py-4 border-t border-slate-200 animate-in slide-in-from-top-2">
            <div className="space-y-3">
              {/* Role Switcher in Mobile */}
              <div className="p-3 bg-slate-50 rounded-xl">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Switch Role</p>
                <div className="space-y-2">
                  {roles.map((role) => (
                    <button
                      key={role.id}
                      onClick={() => { onSwitchRole(role.id); setMobileMenuOpen(false); }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                        userRole === role.id
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <role.icon className={`w-5 h-5 ${userRole === role.id ? 'text-indigo-600' : 'text-slate-400'}`} />
                      <div className="flex-1 text-left">
                        <p className="font-medium">{role.label}</p>
                        <p className="text-xs text-slate-500">{role.description}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Dashboard Link in Mobile */}
              <a
                href={currentRole.path}
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full flex items-center gap-3 px-4 py-3 text-base font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors"
              >
                <LayoutDashboard className="w-5 h-5" />
                <span>Open Dashboard</span>
              </a>

              <div className="pt-2 border-t border-slate-200">
                <a
                  href={APP_CONFIG.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition-colors"
                >
                  GitHub Repository
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};