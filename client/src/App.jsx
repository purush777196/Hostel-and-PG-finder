import React, { useCallback, useEffect, useState } from 'react';
import { MainLayout } from './layouts/MainLayout';
import { LandingPage } from './pages/LandingPage';
import { OwnerDashboard } from './pages/owner/OwnerDashboard';
import { PropertyFormPage } from './pages/owner/PropertyFormPage';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { AdminDashboard } from './pages/admin/AdminDashboard';

function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [userRole, setUserRole] = useState(() => localStorage.getItem('userRole') || 'student');
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : { id: 'tenant-1', name: 'Demo Student', role: 'student', propertyId: 'property-1', roomNumber: '101' };
  });

  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((to) => {
    if (to !== window.location.pathname) {
      window.history.pushState({}, '', to);
      setPathname(to);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const switchRole = useCallback((role) => {
    const roles = {
      student: { id: 'tenant-1', name: 'Demo Student', role: 'student', propertyId: 'property-1', roomNumber: '101' },
      owner: { id: 'owner-1', name: 'Demo Owner', role: 'owner', propertyId: 'property-1' },
      admin: { id: 'admin-1', name: 'Demo Admin', role: 'admin' },
    };
    setUserRole(role);
    setUser(roles[role]);
    localStorage.setItem('userRole', role);
    localStorage.setItem('user', JSON.stringify(roles[role]));
    navigate(role === 'student' ? '/dashboard/student' : role === 'owner' ? '/dashboard/owner' : '/dashboard/admin');
  }, [navigate]);

  const renderRoute = () => {
    if (pathname === '/dashboard/student' || (pathname === '/' && userRole === 'student')) {
      return <StudentDashboard onNavigate={navigate} user={user} />;
    }

    if (pathname === '/dashboard/owner' || (pathname === '/owner/dashboard' && userRole === 'owner')) {
      return <OwnerDashboard onNavigate={navigate} user={user} />;
    }

    if (pathname === '/dashboard/admin' || (pathname === '/admin' && userRole === 'admin')) {
      return <AdminDashboard onNavigate={navigate} user={user} />;
    }

    if (pathname === '/owner/properties/new') {
      return <PropertyFormPage onNavigate={navigate} />;
    }

    const editMatch = pathname.match(/^\/owner\/properties\/([^/]+)\/edit$/);
    if (editMatch) {
      return <PropertyFormPage propertyId={editMatch[1]} onNavigate={navigate} />;
    }

    return <LandingPage />;
  };

  return <MainLayout user={user} userRole={userRole} onSwitchRole={switchRole}>{renderRoute()}</MainLayout>;
}

export default App;