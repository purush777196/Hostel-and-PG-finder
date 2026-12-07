import React, { useCallback, useEffect, useState } from 'react';
import { MainLayout } from './layouts/MainLayout';
import { LandingPage } from './pages/LandingPage';
import { OwnerDashboard } from './pages/owner/OwnerDashboard';
import { PropertyFormPage } from './pages/owner/PropertyFormPage';

function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);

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

  const renderRoute = () => {
    if (pathname === '/owner/dashboard') {
      return <OwnerDashboard onNavigate={navigate} />;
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

  return <MainLayout>{renderRoute()}</MainLayout>;
}

export default App;

