import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Suspense, lazy } from 'react';

import { AuthProvider } from './context/AuthContext';
import ProtectedRoute   from './components/ProtectedRoute';
import NavBar           from './components/NavBar';

// Normal (eager) imports for the main pages
import LoginPage           from './pages/LoginPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage  from './pages/MyAppointmentsPage';

// Lazy import for DoctorPanel – React will split this into a separate JS chunk.
// The chunk is only downloaded when a user first navigates to /doctor.
const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));

function App() {
  return (
    // AuthProvider wraps everything so every component can access auth state
    <AuthProvider>
      <BrowserRouter>
        {/* NavBar is always visible at the top */}
        <NavBar />

        <main>
          <Routes>
            {/* Public route: Login page */}
            <Route path="/" element={<LoginPage />} />

            {/* Protected route: Book Appointment (any logged-in user) */}
            <Route
              path="/book"
              element={
                <ProtectedRoute>
                  <BookAppointmentPage />
                </ProtectedRoute>
              }
            />

            {/* Protected route: My Appointments (any logged-in user) */}
            <Route
              path="/my-appointments"
              element={
                <ProtectedRoute>
                  <MyAppointmentsPage />
                </ProtectedRoute>
              }
            />

            {/* Lazy-loaded route: Doctor Panel (role = doctor only) */}
            {/* Suspense shows the fallback UI while the chunk is downloading */}
            <Route
              path="/doctor"
              element={
                <ProtectedRoute requiredRole="doctor">
                  <Suspense fallback={<div className="lazy-fallback">Loading doctor tools…</div>}>
                    <DoctorPanel />
                  </Suspense>
                </ProtectedRoute>
              }
            />

            {/* Catch-all: redirect unknown paths to login */}
            <Route path="*" element={<LoginPage />} />
          </Routes>
        </main>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
