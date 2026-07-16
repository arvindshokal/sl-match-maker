import { useEffect } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { ProtectedRoute } from './components/ProtectedRoute';
import PageTransition from './components/PageTransition';
import { Spinner } from './components/Loader';
import { useAuthStore } from './store/authStore';
import './store/themeStore';
import LoginPage from './pages/LoginPage';
import SuperAdminPage from './pages/SuperAdminPage';
import DashboardPage from './pages/DashboardPage';
import MembersPage from './pages/MembersPage';
import MatchesPage from './pages/MatchesPage';
import MatchDetailPage from './pages/MatchDetailPage';
import SchedulePage from './pages/SchedulePage';

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route
          path="/login"
          element={
            <PageTransition>
              <LoginPage />
            </PageTransition>
          }
        />

        <Route element={<ProtectedRoute roles={['superadmin']} />}>
          <Route
            path="/superadmin"
            element={
              <PageTransition>
                <SuperAdminPage />
              </PageTransition>
            }
          />
        </Route>

        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route
            path="/dashboard"
            element={
              <PageTransition>
                <DashboardPage />
              </PageTransition>
            }
          />
          <Route
            path="/members"
            element={
              <PageTransition>
                <MembersPage />
              </PageTransition>
            }
          />
          <Route
            path="/matches"
            element={
              <PageTransition>
                <MatchesPage />
              </PageTransition>
            }
          />
          <Route
            path="/matches/:id"
            element={
              <PageTransition>
                <MatchDetailPage />
              </PageTransition>
            }
          />
          <Route
            path="/schedule"
            element={
              <PageTransition>
                <SchedulePage />
              </PageTransition>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const loading = useAuthStore((s) => s.loading);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-primary">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <AnimatedRoutes />
    </BrowserRouter>
  );
}
