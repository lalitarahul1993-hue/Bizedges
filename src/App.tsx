import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { LandingPage } from './pages/LandingPage';
import { SuperAdminDashboard } from './pages/SuperAdminDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { StaffDashboard } from './pages/StaffDashboard';
import { PrintHost } from './components/PrintHost';
import { ToastContainer } from './components/ToastContainer';
import type { UserRole } from './types';

function RoleRoute({
  requiredRole,
  children,
}: {
  requiredRole: UserRole;
  children: React.ReactNode;
}) {
  const { session, quickLoginDemo } = useApp();

  // If someone navigates directly to /super-admin, /admin, or /staff via URL,
  // auto-initialize the corresponding demo session smoothly so Vercel direct route loads always work.
  useEffect(() => {
    if (!session || session.role !== requiredRole) {
      quickLoginDemo(requiredRole);
    }
  }, [requiredRole, session?.role]);

  if (!session || session.role !== requiredRole) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-sm text-slate-500">
        Loading workspace...
      </div>
    );
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/super-admin"
            element={
              <RoleRoute requiredRole="super_admin">
                <SuperAdminDashboard />
              </RoleRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <RoleRoute requiredRole="admin">
                <AdminDashboard />
              </RoleRoute>
            }
          />
          <Route
            path="/staff"
            element={
              <RoleRoute requiredRole="staff">
                <StaffDashboard />
              </RoleRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <PrintHost />
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
  );
}
