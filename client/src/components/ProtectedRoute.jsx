import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/**
 * Route guard component for authenticated and role-restricted pages.
 * - Redirects unauthenticated users to /login (preserving intended destination).
 * - Redirects authenticated users lacking an allowed role to their own dashboard.
 */
export const ProtectedRoute = ({ allowedRoles, children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="flex items-center space-x-2 text-sm text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
          <span>Verifying session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    // Redirect to the user's own dashboard based on their role
    const userDashboard = user.role === 'owner'
      ? '/dashboard/owner'
      : user.role === 'admin'
        ? '/dashboard/admin'
        : '/dashboard/student';
    return <Navigate to={userDashboard} replace />;
  }

  return children;
};

export default ProtectedRoute;
