import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { WorkspaceModeProvider } from './context/WorkspaceModeContext';
import { FirebaseSyncProvider } from './context/FirebaseSyncContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './pages/LandingPage';
import { SuperAdminDashboard } from './pages/SuperAdminDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { StaffDashboard } from './pages/StaffDashboard';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { TermsConditionsPage } from './pages/TermsConditionsPage';
import { RefundPolicyPage } from './pages/RefundPolicyPage';
import { ContactUsPage } from './pages/ContactUsPage';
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
  const { session } = useApp();

  if (!session || session.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <WorkspaceModeProvider>
          <FirebaseSyncProvider>
            <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms-and-conditions" element={<TermsConditionsPage />} />
          <Route path="/refund-policy" element={<RefundPolicyPage />} />
          <Route path="/contact-us" element={<ContactUsPage />} />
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
          </FirebaseSyncProvider>
        </WorkspaceModeProvider>
      </AppProvider>
    </ErrorBoundary>
  );
}
