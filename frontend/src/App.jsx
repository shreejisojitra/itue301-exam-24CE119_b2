import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Suspense, lazy } from 'react';

import { AuthProvider }  from './context/AuthContext';
import ProtectedRoute    from './components/ProtectedRoute';
import NavBar            from './components/NavBar';

// Eager imports – used by most visitors on first load
import LoginPage           from './pages/LoginPage';
import RegisterPage        from './pages/RegisterPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage  from './pages/MyAppointmentsPage';

// Lazy imports – separate JS chunks, downloaded only when first visited
const DoctorPanel    = lazy(() => import('./pages/DoctorPanel'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));

function LazyFallback({ label = 'Loading…' }) {
  return (
    <div className="lazy-fallback">
      <span className="spinner" />
      <span>{label}</span>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        {/* Sticky top navigation – always visible */}
        <NavBar />

        <main>
          <Routes>
            {/* ── Public ── */}
            <Route path="/"         element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* ── Patient only ── */}
            <Route
              path="/book"
              element={
                <ProtectedRoute requiredRole="patient">
                  <BookAppointmentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-appointments"
              element={
                <ProtectedRoute requiredRole="patient">
                  <MyAppointmentsPage />
                </ProtectedRoute>
              }
            />

            {/* ── Doctor only – lazy loaded ── */}
            <Route
              path="/doctor"
              element={
                <ProtectedRoute requiredRole="doctor">
                  <Suspense fallback={<LazyFallback label="Loading doctor tools…" />}>
                    <DoctorPanel />
                  </Suspense>
                </ProtectedRoute>
              }
            />

            {/* ── Admin only – lazy loaded ── */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRole="admin">
                  <Suspense fallback={<LazyFallback label="Loading admin dashboard…" />}>
                    <AdminDashboard />
                  </Suspense>
                </ProtectedRoute>
              }
            />

            {/* ── Catch-all: redirect to login ── */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
