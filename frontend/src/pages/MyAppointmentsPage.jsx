import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AppointmentCard from '../components/AppointmentCard';

// Base URL comes from the Vite environment variable set in .env
// e.g. VITE_API_URL=http://localhost:5000
const API = import.meta.env.VITE_API_URL;

function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  // ── Three required states (exam spec) ──────────────────────────────────
  const [appointments, setAppointments] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState('');

  // ── Client-side filter states ──────────────────────────────────────────
  // Changing these never triggers a new API call; they filter the already-
  // fetched appointments array.
  const [statusFilter,    setStatusFilter]    = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  // ── Fetch appointments once on mount ───────────────────────────────────
  useEffect(() => {
    async function fetchAppointments() {
      // Reset error on every attempt
      setError('');
      try {
        const res = await fetch(`${API}/api/v1/appointments/my`, {
          // Send the JWT so the backend knows who is requesting
          headers: { Authorization: `Bearer ${token}` },
        });

        // 401 means the token is missing, invalid, or expired
        if (res.status === 401) {
          logout();          // clear auth state and localStorage
          navigate('/');     // redirect to login page
          return;
        }

        // Any other non-OK status is a generic failure
        if (!res.ok) {
          throw new Error('Failed to load appointments');
        }

        const data = await res.json();
        // The backend returns { appointments: [...] }
        setAppointments(data.appointments);
      } catch (err) {
        // Show the exact exam-spec error message on any failure
        setError('Unable to load your appointments. Please try again.');
      } finally {
        // Always clear the loading spinner – even on error (exam requirement)
        setLoading(false);
      }
    }

    fetchAppointments();
  }, [token]); // re-run only if the token changes (e.g. after re-login)

  // ── Cancel handler ─────────────────────────────────────────────────────
  // Uses the appointment's _id (MongoDB ObjectId) for the PATCH request.
  // After success, updates that one item in state WITHOUT re-fetching the
  // whole list (exam requirement).
  async function handleCancel(appointmentNo) {
    // Find the full appointment object so we can get its _id
    const appt = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!appt) return;

    try {
      const res = await fetch(`${API}/api/v1/appointments/${appt._id}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Could not cancel appointment');
      }

      const data = await res.json();
      // Replace only the cancelled appointment in state using the server response
      // This avoids a full re-fetch (exam requirement)
      setAppointments((prev) =>
        prev.map((a) => (a._id === appt._id ? data.appointment : a))
      );
    } catch (err) {
      alert(err.message || 'Could not cancel appointment. Please try again.');
    }
  }

  // ── Combined client-side filter ────────────────────────────────────────
  // Both dropdowns filter the same already-fetched array simultaneously.
  // Pattern from exam hint:
  //   appointments.filter(a =>
  //     (status==='All' || a.status===status) &&
  //     (type==='All'   || a.visitType===type))
  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter    === 'All' || a.status    === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
  );

  // ── Render: loading state ──────────────────────────────────────────────
  if (loading) {
    return (
      <div className="page-container">
        <div className="loading-spinner">
          <p>⏳ Loading your appointments…</p>
        </div>
      </div>
    );
  }

  // ── Render: error state ────────────────────────────────────────────────
  if (error) {
    return (
      <div className="page-container">
        <div className="alert alert-error">{error}</div>
      </div>
    );
  }

  // ── Render: main view ──────────────────────────────────────────────────
  return (
    <div className="page-container">
      <h2>My Appointments</h2>
      <p className="page-subtitle">
        {appointments.length} appointment{appointments.length !== 1 ? 's' : ''} found.
      </p>

      {/* ── Client-side filters ── */}
      <div className="filters-row">
        {/* Status dropdown */}
        <div className="form-group filter-group">
          <label htmlFor="statusFilter">Filter by Status</label>
          <select
            id="statusFilter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All</option>
            <option value="booked">Booked</option>
            <option value="checked-in">Checked-In</option>
            <option value="in-consultation">In-Consultation</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {/* Visit-type dropdown */}
        <div className="form-group filter-group">
          <label htmlFor="visitTypeFilter">Filter by Visit Type</label>
          <select
            id="visitTypeFilter"
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            <option value="All">All</option>
            <option value="in-person">In-Person</option>
            <option value="video">Video</option>
          </select>
        </div>
      </div>

      {/* ── Appointment cards ── */}
      {filteredAppointments.length === 0 ? (
        <div className="empty-state">
          <p>No appointments match your filters.</p>
        </div>
      ) : (
        <div className="cards-grid">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id}
              appointmentNo={appt.appointmentNo}
              // doctorId is populated by backend with .populate('doctorId','name specialization')
              doctorName={appt.doctorId?.name || 'Unknown Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default MyAppointmentsPage;
