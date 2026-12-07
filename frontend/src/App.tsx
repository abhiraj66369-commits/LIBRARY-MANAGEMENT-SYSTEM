import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AppLayout } from './layouts/AppLayout';

// Pages
import { LoginPage } from './pages/auth/LoginPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { BooksPage } from './pages/books/BooksPage';
import { BookFormPage } from './pages/books/BookFormPage';
import { BookDetailPage } from './pages/books/BookDetailPage';
import { MembersPage } from './pages/members/MembersPage';
import { MemberFormPage } from './pages/members/MemberFormPage';
import { MemberDetailPage } from './pages/members/MemberDetailPage';
import { IssueBookPage } from './pages/issue/IssueBookPage';
import { ReturnBookPage } from './pages/return/ReturnBookPage';
import { FinesPage } from './pages/fines/FinesPage';
import { ReportsPage } from './pages/reports/ReportsPage';
import { AnalyticsPage } from './pages/analytics/AnalyticsPage';
import { SettingsPage } from './pages/settings/SettingsPage';
import { UsersPage } from './pages/users/UsersPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { BackupPage } from './pages/backup/BackupPage';
import { AdmissionPage } from './pages/admission/AdmissionPage';
import { CppEngineeringLabPage } from './pages/cpp-lab/CppEngineeringLabPage';
import { PresentationPage } from './pages/presentation/PresentationPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-900 text-white">
        <div className="flex items-center gap-2 text-sm">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
          Loading LMS...
        </div>
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdmin, loading } = useAuth();
  if (loading) return null;
  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
        <Routes>
          {/* Public Route */}
          <Route path="/login" element={<LoginPage />} />

          {/* Protected Routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />

            {/* Books */}
            <Route path="books" element={<BooksPage />} />
            <Route path="books/new" element={<BookFormPage />} />
            <Route path="books/:id" element={<BookDetailPage />} />
            <Route path="books/:id/edit" element={<BookFormPage />} />

            {/* Student Admission */}
            <Route path="admissions" element={<AdmissionPage />} />

            {/* Members */}
            <Route path="members" element={<MembersPage />} />
            <Route path="members/new" element={<MemberFormPage />} />
            <Route path="members/:id" element={<MemberDetailPage />} />
            <Route path="members/:id/edit" element={<MemberFormPage />} />

            {/* Circulation */}
            <Route path="issue-book" element={<IssueBookPage />} />
            <Route path="return-book" element={<ReturnBookPage />} />
            <Route path="fines" element={<FinesPage />} />

            {/* C++ Engineering Lab */}
            <Route path="cpp-lab" element={<CppEngineeringLabPage />} />
            <Route path="presentation" element={<PresentationPage />} />

            {/* Insights & Reports */}
            <Route path="reports" element={<ReportsPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />

            {/* Settings & Profile */}
            <Route path="settings" element={<SettingsPage />} />
            <Route path="profile" element={<ProfilePage />} />

            {/* Admin Only */}
            <Route
              path="users"
              element={
                <AdminRoute>
                  <UsersPage />
                </AdminRoute>
              }
            />
            <Route
              path="backup-restore"
              element={
                <AdminRoute>
                  <BackupPage />
                </AdminRoute>
              }
            />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </ThemeProvider>
);
};

export default App;
