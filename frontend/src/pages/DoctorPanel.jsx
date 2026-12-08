// DoctorPanel – lazy-loaded via React.lazy + Suspense in App.jsx.
// Accessible only to users with role 'doctor'.
// Fetches real appointments from the API, allows status advances and availability toggle.

import { useState, useEffect, useCallback } from 'react';
import {
  Users, Clock, CheckCircle, ArrowRight,
  Stethoscope, Video, User, CalendarClock,
  Activity, ToggleLeft, ToggleRight, AlertCircle,
  Calendar, RefreshCw, Phone, Mail,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const API = import.meta.env.VITE_API_URL;

// Status transition order (exam spec – forward only)
const STATUS_ORDER = ['booked', 'checked-in', 'in-consultation', 'completed'];

const STATUS_LABEL = {
  'booked':          'Booked',
  'checked-in':      'Checked In',
  'in-consultation': 'In Consultation',
  'completed':       'Completed',
  'cancelled':       'Cancelled',
};

const STATUS_BADGE = {
  'booked':          'badge-booked',
  'checked-in':      'badge-checkedin',
  'in-consultation': 'badge-inconsultation',
  'completed':       'badge-completed',
  'cancelled':       'badge-cancelled',
};

const NEXT_ACTION_LABEL = {
  'booked':          'Mark Checked In',
  'checked-in':      'Start Consultation',
  'in-consultation': 'Complete Visit',
};

const NEXT_ACTION_ICON = {
  'booked':          <User size={14} />,
  'checked-in':      <Stethoscope size={14} />,
  'in-consultation': <CheckCircle size={14} />,
};

function getInitials(name = '') {
  return name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

// Returns today's date string in YYYY-MM-DD (UTC) for comparison
function todayUTC() {
  return new Date().toISOString().split('T')[0];
}

// Skeleton placeholder cards
function SkeletonCards() {
  return (
    <div className="cards-grid">
      {[1, 2, 3].map((n) => (
        <div key={n} className="skeleton-card">
          <div className="skeleton skeleton-line" style={{ width: '50%', height: '12px' }} />
          <div className="skeleton skeleton-line" style={{ width: '70%', height: '10px', marginTop: '0.5rem' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.75rem' }}>
            <div className="skeleton skeleton-line" style={{ width: '80%' }} />
            <div className="skeleton skeleton-line" style={{ width: '65%' }} />
            <div className="skeleton skeleton-line" style={{ width: '55%' }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function DoctorPanel() {
  const { user, token, doctorProfileId, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState('');

  // Availability state – loaded from the doctor profile
  const [isAvailable,       setIsAvailable]       = useState(true);
  const [togglingAvail,     setTogglingAvail]     = useState(false);
  const [availError,        setAvailError]        = useState('');

  // Status-advance loading guard: stores the _id of the appt being updated
  const [advancingId, setAdvancingId] = useState(null);

  // Date filter: 'today' | 'upcoming' | 'all'
  const [dateFilter, setDateFilter] = useState('today');

  // ── Fetch appointments ──────────────────────────────────────────────────────
  const fetchAppointments = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/v1/appointments/doctor`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) { logout(); navigate('/'); return; }
      if (!res.ok) throw new Error('Failed to load appointments.');

      const data = await res.json();
      setAppointments(data.appointments);
    } catch (err) {
      setError(err.message || 'Unable to load appointments.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  // ── Fetch doctor profile to get current availability ───────────────────────
  const fetchDoctorAvailability = useCallback(async () => {
    if (!doctorProfileId) return;
    try {
      const res = await fetch(`${API}/api/v1/doctors`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      const myDoc = data.doctors.find((d) => d._id === doctorProfileId);
      if (myDoc) setIsAvailable(myDoc.isAvailable);
    } catch {
      // non-critical – ignore
    }
  }, [doctorProfileId, token]);

  useEffect(() => {
    fetchAppointments();
    fetchDoctorAvailability();
  }, [fetchAppointments, fetchDoctorAvailability]);

  // ── Toggle availability ─────────────────────────────────────────────────────
  async function handleToggleAvailability() {
    if (!doctorProfileId) {
      setAvailError('No doctor profile linked to your account.');
      return;
    }
    setTogglingAvail(true);
    setAvailError('');
    try {
      const res = await fetch(`${API}/api/v1/doctors/${doctorProfileId}`, {
        method:  'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Could not update availability.');
      }
      const data = await res.json();
      setIsAvailable(data.doctor.isAvailable);
    } catch (err) {
      setAvailError(err.message);
    } finally {
      setTogglingAvail(false);
    }
  }

  // ── Advance appointment status ──────────────────────────────────────────────
  async function handleAdvanceStatus(apptId) {
    setAdvancingId(apptId);
    try {
      const res = await fetch(`${API}/api/v1/appointments/${apptId}/status`, {
        method:  'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Status update failed.');
      }
      const data = await res.json();
      // Update just the changed appointment in state – no full re-fetch needed
      setAppointments((prev) =>
        prev.map((a) => (a._id === apptId ? { ...a, status: data.appointment.status } : a))
      );
    } catch (err) {
      alert(err.message);
    } finally {
      setAdvancingId(null);
    }
  }

  // ── Client-side date filter ─────────────────────────────────────────────────
  const today = todayUTC();

  const filteredAppointments = appointments.filter((a) => {
    const apptDate = new Date(a.date).toISOString().split('T')[0];
    if (dateFilter === 'today')    return apptDate === today;
    if (dateFilter === 'upcoming') return apptDate > today;
    return true; // 'all'
  });

  // ── Stats computed from ALL appointments (not filtered) ────────────────────
  const todayAppts   = appointments.filter((a) => new Date(a.date).toISOString().split('T')[0] === today);
  const totalToday   = todayAppts.length;
  const waiting      = todayAppts.filter((a) => a.status === 'booked').length;
  const inProgress   = todayAppts.filter((a) => a.status === 'checked-in' || a.status === 'in-consultation').length;
  const completedToday = todayAppts.filter((a) => a.status === 'completed').length;

  // ── Render: loading ─────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="page-wrapper">
        <div className="page-header">
          <h1>Doctor Dashboard</h1>
          <p>Loading your patient queue…</p>
        </div>
        <SkeletonCards />
      </div>
    );
  }

  // ── Render: error ────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="page-wrapper">
        <div className="page-header"><h1>Doctor Dashboard</h1></div>
        <div className="alert alert-error">
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          {error}
          <button
            onClick={fetchAppointments}
            className="btn-outline"
            style={{ marginLeft: 'auto', padding: '0.3rem 0.75rem', fontSize: '0.8rem' }}
          >
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrapper">

      {/* ── Page header with availability toggle ── */}
      <div className="doctor-panel-header">
        <div>
          <h1>Doctor Dashboard</h1>
          <p>Welcome back, <strong>{user?.name || 'Doctor'}</strong>. Here is your patient queue.</p>
        </div>

        <div className="availability-control">
          {availError && (
            <span style={{ fontSize: '0.78rem', color: 'var(--error)', marginRight: '0.5rem' }}>
              {availError}
            </span>
          )}
          <button
            className={`availability-toggle-btn ${isAvailable ? 'avail-on' : 'avail-off'}`}
            onClick={handleToggleAvailability}
            disabled={togglingAvail}
            title={isAvailable ? 'Click to go unavailable' : 'Click to go available'}
          >
            {togglingAvail ? (
              <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
            ) : isAvailable ? (
              <ToggleRight size={18} />
            ) : (
              <ToggleLeft size={18} />
            )}
            {isAvailable ? 'Available' : 'Unavailable'}
          </button>
        </div>
      </div>

      {/* ── Stats row (today only) ── */}
      <div className="doctor-stats-row">
        <div className="stat-card">
          <div className="stat-card-icon navy"><CalendarClock size={18} /></div>
          <div className="stat-card-value">{totalToday}</div>
          <div className="stat-card-label">Today's Total</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon teal"><Clock size={18} /></div>
          <div className="stat-card-value">{waiting}</div>
          <div className="stat-card-label">Waiting</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon orange"><Activity size={18} /></div>
          <div className="stat-card-value">{inProgress}</div>
          <div className="stat-card-label">In Progress</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon green"><CheckCircle size={18} /></div>
          <div className="stat-card-value">{completedToday}</div>
          <div className="stat-card-label">Completed</div>
        </div>
      </div>

      {/* ── Queue header with date filter ── */}
      <div className="queue-section-header">
        <div>
          <h3>Appointment Queue</h3>
          <p>
            {filteredAppointments.length === 0
              ? 'No appointments for the selected period.'
              : `${filteredAppointments.length} appointment${filteredAppointments.length !== 1 ? 's' : ''} shown.`}
          </p>
        </div>
        <div className="date-filter-tabs">
          {['today', 'upcoming', 'all'].map((f) => (
            <button
              key={f}
              className={`date-filter-tab${dateFilter === f ? ' active' : ''}`}
              onClick={() => setDateFilter(f)}
            >
              {f === 'today' ? 'Today' : f === 'upcoming' ? 'Upcoming' : 'All'}
            </button>
          ))}
        </div>
      </div>

      {/* ── Queue cards ── */}
      {filteredAppointments.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon"><Users size={26} /></div>
          <h3>No appointments</h3>
          <p>
            {dateFilter === 'today'
              ? 'No patients scheduled for today.'
              : dateFilter === 'upcoming'
              ? 'No upcoming appointments found.'
              : 'You have no appointments yet.'}
          </p>
        </div>
      ) : (
        <div className="cards-grid">
          {filteredAppointments.map((appt) => {
            const stepIndex   = STATUS_ORDER.indexOf(appt.status);
            const isCompleted = appt.status === 'completed';
            const isCancelled = appt.status === 'cancelled';
            const isAdvancing = advancingId === appt._id;
            const badgeClass  = STATUS_BADGE[appt.status] || 'badge-grey';
            const patientName = appt.patientId?.name || 'Unknown Patient';

            return (
              <div key={appt._id} className="doctor-appt-card">

                {/* Card header */}
                <div className="doctor-appt-card-header">
                  <span className="doctor-appt-no">#{appt.appointmentNo}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    {appt.visitType === 'video' ? (
                      <span className="visit-tag visit-tag-video"><Video size={10} />Video</span>
                    ) : (
                      <span className="visit-tag visit-tag-inperson"><User size={10} />In-Person</span>
                    )}
                    <span className={`status-badge ${badgeClass}`}>{STATUS_LABEL[appt.status]}</span>
                  </div>
                </div>

                {/* Card body */}
                <div className="doctor-appt-body">
                  {/* Patient info */}
                  <div className="patient-row">
                    <div className="patient-avatar">{getInitials(patientName)}</div>
                    <div>
                      <div className="patient-name">{patientName}</div>
                      {appt.patientId?.phone && (
                        <div className="patient-meta" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Phone size={11} /> {appt.patientId.phone}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Details */}
                  <div className="doctor-appt-details">
                    <div className="detail-item">
                      <Calendar size={13} />
                      Date: <strong>{formatDate(appt.date)}</strong>
                    </div>
                    <div className="detail-item">
                      <Clock size={13} />
                      Slot: <strong>{appt.timeSlot}</strong>
                    </div>
                    <div className="detail-item">
                      {appt.visitType === 'video' ? <Video size={13} /> : <User size={13} />}
                      {appt.visitType === 'video' ? 'Video Consultation' : 'In-Person Visit'}
                    </div>
                  </div>

                  {/* Progress dots – skip for cancelled */}
                  {!isCancelled && stepIndex >= 0 && (
                    <div className="status-flow" style={{ marginTop: '0.9rem' }}>
                      {STATUS_ORDER.map((s, i) => (
                        <span
                          key={s}
                          className={`status-flow-step${i < stepIndex ? ' done' : ''}${i === stepIndex ? ' current' : ''}`}
                          title={STATUS_LABEL[s]}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Card footer */}
                <div className="doctor-appt-footer">
                  {isCancelled ? (
                    <span className="badge-cancelled status-badge">Cancelled</span>
                  ) : isCompleted ? (
                    <span className="appt-completed-badge">
                      <CheckCircle size={14} /> Visit Completed
                    </span>
                  ) : (
                    <>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        Step {stepIndex + 1} of {STATUS_ORDER.length}
                      </span>
                      <button
                        className="btn-advance"
                        onClick={() => handleAdvanceStatus(appt._id)}
                        disabled={isAdvancing}
                      >
                        {isAdvancing ? (
                          <span className="spinner" style={{ width: 13, height: 13, borderWidth: 2 }} />
                        ) : (
                          NEXT_ACTION_ICON[appt.status]
                        )}
                        {NEXT_ACTION_LABEL[appt.status]}
                        <ArrowRight size={13} />
                      </button>
                    </>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}

export default DoctorPanel;
