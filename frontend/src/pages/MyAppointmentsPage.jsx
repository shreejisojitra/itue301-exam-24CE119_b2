import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { CalendarPlus, SlidersHorizontal, Calendar, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AppointmentCard from '../components/AppointmentCard';

const API = import.meta.env.VITE_API_URL;

// Skeleton placeholder while loading
function SkeletonCards() {
  return (
    <div className="cards-grid">
      {[1, 2, 3].map((n) => (
        <div key={n} className="skeleton-card">
          <div className="skeleton skeleton-line" style={{ width: '60%', height: '12px' }} />
          <div className="skeleton skeleton-line" style={{ width: '40%', height: '10px' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.25rem' }}>
            <div className="skeleton skeleton-line" style={{ width: '80%' }} />
            <div className="skeleton skeleton-line" style={{ width: '70%' }} />
            <div className="skeleton skeleton-line" style={{ width: '55%' }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  // ── Required states (exam spec) ───────────────────────────────────────
  const [appointments, setAppointments] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState('');

  // ── Client-side filter states ─────────────────────────────────────────
  const [statusFilter,    setStatusFilter]    = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  // ── Fetch on mount ────────────────────────────────────────────────────
  useEffect(() => {
    async function fetchAppointments() {
      setError('');
      try {
        const res = await fetch(`${API}/api/v1/appointments/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }

        if (!res.ok) throw new Error('Failed to load appointments');

        const data = await res.json();
        setAppointments(data.appointments);
      } catch {
        setError('Unable to load your appointments. Please try again.');
      } finally {
        setLoading(false);
      }
    }

    fetchAppointments();
  }, [token]); // re-run only if token changes

  // ── Cancel handler ────────────────────────────────────────────────────
  // Updates the cancelled appointment in state WITHOUT re-fetching the list (exam requirement).
  async function handleCancel(appointmentNo) {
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
      // Replace only the cancelled item – no full re-fetch (exam requirement)
      setAppointments((prev) =>
        prev.map((a) => (a._id === appt._id ? data.appointment : a))
      );
    } catch (err) {
      alert(err.message || 'Could not cancel. Please try again.');
    }
  }

  // ── Combined client-side filter ───────────────────────────────────────
  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter    === 'All' || a.status    === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
  );

  // ── Render: loading ───────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="page-wrapper">
        <div className="page-header">
          <h1>My Appointments</h1>
          <p>Loading your appointments…</p>
        </div>
        <SkeletonCards />
      </div>
    );
  }

  // ── Render: error ─────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="page-wrapper">
        <div className="my-appts-header">
          <div className="my-appts-title">
            <h1>My Appointments</h1>
          </div>
        </div>
        <div className="alert alert-error">
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          {error}
        </div>
      </div>
    );
  }

  // ── Render: main ──────────────────────────────────────────────────────
  return (
    <div className="page-wrapper">

      {/* Page header */}
      <div className="my-appts-header">
        <div className="my-appts-title">
          <h1>My Appointments</h1>
          <p>
            {appointments.length === 0
              ? 'No appointments found.'
              : `${appointments.length} appointment${appointments.length !== 1 ? 's' : ''} on record.`}
          </p>
        </div>
        <div className="my-appts-cta">
          <Link to="/book" className="btn-primary" style={{ textDecoration: 'none' }}>
            <CalendarPlus size={16} />
            Book New
          </Link>
        </div>
      </div>

      {/* Filters bar */}
      <div className="filters-bar">
        <SlidersHorizontal size={16} style={{ color: 'var(--text-muted)', flexShrink: 0, alignSelf: 'center' }} />

        <div>
          <div className="filter-label">Status</div>
          <select
            className="filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="booked">Booked</option>
            <option value="checked-in">Checked In</option>
            <option value="in-consultation">In Consultation</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div>
          <div className="filter-label">Visit Type</div>
          <select
            className="filter-select"
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            <option value="All">All Types</option>
            <option value="in-person">In-Person</option>
            <option value="video">Video</option>
          </select>
        </div>

        <div className="filters-summary">
          Showing {filteredAppointments.length} of {appointments.length}
        </div>
      </div>

      {/* Cards */}
      {filteredAppointments.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Calendar size={26} />
          </div>
          <h3>No appointments found</h3>
          <p>
            {appointments.length === 0
              ? 'You have not booked any appointments yet.'
              : 'No appointments match the selected filters.'}
          </p>
          {appointments.length === 0 && (
            <Link to="/book" className="btn-primary" style={{ marginTop: '1.25rem', textDecoration: 'none' }}>
              <CalendarPlus size={15} />
              Book your first appointment
            </Link>
          )}
        </div>
      ) : (
        <div className="cards-grid">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id}
              appointmentNo={appt.appointmentNo}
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
