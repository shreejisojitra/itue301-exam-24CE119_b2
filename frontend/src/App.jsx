import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { Activity } from 'lucide-react';

import { AuthProvider } from './context/AuthContext';
import ProtectedRoute   from './components/ProtectedRoute';
import NavBar           from './components/NavBar';

// Eager imports for the main pages
import LoginPage           from './pages/LoginPage';
import RegisterPage        from './pages/RegisterPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage  from './pages/MyAppointmentsPage';

// Lazy import for DoctorPanel – separate JS chunk, downloaded on first visit to /doctor
const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));

// Loading fallback shown while the DoctorPanel chunk downloads
function LazyFallback() {
  return (
    <div className="lazy-fallback">
      <span className="spinner" />
      <span>Loading doctor tools…</span>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        {/* Sticky top navigation */}
        <NavBar />

        {/* Page content – no extra padding here; each page manages its own layout */}
        <main>
          <Routes>
            {/* Public */}
            <Route path="/"         element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Protected: any logged-in user */}
            <Route
              path="/book"
              element={
                <ProtectedRoute>
                  <BookAppointmentPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/my-appointments"
              element={
                <ProtectedRoute>
                  <MyAppointmentsPage />
                </ProtectedRoute>
              }
            />

            {/* Protected: doctors only – lazy loaded */}
            <Route
              path="/doctor"
              element={
                <ProtectedRoute requiredRole="doctor">
                  <Suspense fallback={<LazyFallback />}>
                    <DoctorPanel />
                  </Suspense>
                </ProtectedRoute>
              }
            />

            {/* Catch-all */}
            <Route path="*" element={<LoginPage />} />
          </Routes>
        </main>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
