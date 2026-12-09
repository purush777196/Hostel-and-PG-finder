import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { MainLayout } from './layouts/MainLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfilePage } from './pages/ProfilePage';
import { OwnerDashboard } from './pages/owner/OwnerDashboard';
import { PropertyFormPage } from './pages/owner/PropertyFormPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { AdminPanelPage } from './pages/AdminPanelPage';

const OwnerPropertyEditRoute = ({ onNavigate }) => {
  const { propertyId } = useParams();
  return <PropertyFormPage propertyId={propertyId} onNavigate={onNavigate} />;
};

function AppRoutes() {
  const navigate = useNavigate();

  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/bookings"
          element={
            <ProtectedRoute allowedRoles={['seeker', 'admin']}>
              <MyBookingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/owner/dashboard"
          element={
            <ProtectedRoute allowedRoles={['owner', 'admin']}>
              <OwnerDashboard onNavigate={navigate} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/owner/properties/new"
          element={
            <ProtectedRoute allowedRoles={['owner', 'admin']}>
              <PropertyFormPage onNavigate={navigate} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/owner/properties/:propertyId/edit"
          element={
            <ProtectedRoute allowedRoles={['owner', 'admin']}>
              <OwnerPropertyEditRoute onNavigate={navigate} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminPanelPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MainLayout>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
