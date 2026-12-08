// DoctorPanel – lazy-loaded via React.lazy + Suspense in App.jsx.
// Accessible only to users with role 'doctor'.
// Manages the patient queue with status transitions.

import { useState } from 'react';
import {
  Users, Clock, CheckCircle, ArrowRight,
  Stethoscope, Video, User, CalendarClock,
  Activity,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// Status transition order (exam spec)
const STATUS_ORDER = ['booked', 'checked-in', 'in-consultation', 'completed'];

const STATUS_LABEL = {
  'booked':          'Booked',
  'checked-in':      'Checked In',
  'in-consultation': 'In Consultation',
  'completed':       'Completed',
};

const STATUS_BADGE = {
  'booked':          'badge-booked',
  'checked-in':      'badge-checkedin',
  'in-consultation': 'badge-inconsultation',
  'completed':       'badge-completed',
};

// Next-action label for the advance button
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

function getInitials(name) {
  return name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
}

function DoctorPanel() {
  const { user } = useAuth();

  const [queue, setQueue] = useState([
    {
      _id: 'a1',
      appointmentNo: 'MS1700000001',
      patientName: 'Ravi Shah',
      timeSlot: '09:30',
      visitType: 'in-person',
      status: 'booked',
    },
    {
      _id: 'a2',
      appointmentNo: 'MS1700000005',
      patientName: 'Meera Joshi',
      timeSlot: '10:00',
      visitType: 'video',
      status: 'checked-in',
    },
    {
      _id: 'a3',
      appointmentNo: 'MS1700000009',
      patientName: 'Arjun Mehta',
      timeSlot: '10:30',
      visitType: 'in-person',
      status: 'in-consultation',
    },
  ]);

  // Move appointment to next status (forward only)
  function advanceStatus(apptId) {
    setQueue((prev) =>
      prev.map((a) => {
        if (a._id !== apptId) return a;
        const idx = STATUS_ORDER.indexOf(a.status);
        if (idx === STATUS_ORDER.length - 1) return a; // already completed
        return { ...a, status: STATUS_ORDER[idx + 1] };
        // TODO (Task 2): call PATCH /api/v1/appointments/:id/status
      })
    );
  }

  // ── Stat calculations ─────────────────────────────────────────────────
  const total       = queue.length;
  const waiting     = queue.filter((a) => a.status === 'booked').length;
  const inProgress  = queue.filter((a) => a.status === 'checked-in' || a.status === 'in-consultation').length;
  const completed   = queue.filter((a) => a.status === 'completed').length;

  return (
    <div className="page-wrapper">

      {/* Page header */}
      <div className="page-header">
        <h1>Doctor Panel</h1>
        <p>Welcome back, {user?.name || 'Doctor'}. Here is your patient queue for today.</p>
      </div>

      {/* Stats row */}
      <div className="doctor-stats-row">
        <div className="stat-card">
          <div className="stat-card-icon navy">
            <CalendarClock size={18} />
          </div>
          <div className="stat-card-value">{total}</div>
          <div className="stat-card-label">Total Today</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon teal">
            <Clock size={18} />
          </div>
          <div className="stat-card-value">{waiting}</div>
          <div className="stat-card-label">Waiting</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon orange">
            <Activity size={18} />
          </div>
          <div className="stat-card-value">{inProgress}</div>
          <div className="stat-card-label">In Progress</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon green">
            <CheckCircle size={18} />
          </div>
          <div className="stat-card-value">{completed}</div>
          <div className="stat-card-label">Completed</div>
        </div>
      </div>

      {/* Queue header */}
      <div className="queue-section-header">
        <div>
          <h3>Patient Queue</h3>
          <p>{total === 0 ? 'No patients scheduled.' : `${total} patient${total !== 1 ? 's' : ''} scheduled today.`}</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          <Users size={14} />
          Status progresses forward only
        </div>
      </div>

      {/* Queue cards */}
      {queue.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Users size={26} />
          </div>
          <h3>No patients today</h3>
          <p>Your patient queue is empty. Check back later.</p>
        </div>
      ) : (
        <div className="cards-grid">
          {queue.map((appt) => {
            const stepIndex    = STATUS_ORDER.indexOf(appt.status);
            const isCompleted  = appt.status === 'completed';
            const badgeClass   = STATUS_BADGE[appt.status] || 'badge-grey';

            return (
              <div key={appt._id} className="doctor-appt-card">

                {/* Card header */}
                <div className="doctor-appt-card-header">
                  <span className="doctor-appt-no">#{appt.appointmentNo}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    {appt.visitType === 'video' ? (
                      <span className="visit-tag visit-tag-video">
                        <Video size={10} />
                        Video
                      </span>
                    ) : (
                      <span className="visit-tag visit-tag-inperson">
                        <User size={10} />
                        In-Person
                      </span>
                    )}
                    <span className={`status-badge ${badgeClass}`}>
                      {STATUS_LABEL[appt.status]}
                    </span>
                  </div>
                </div>

                {/* Card body */}
                <div className="doctor-appt-body">
                  {/* Patient row */}
                  <div className="patient-row">
                    <div className="patient-avatar">{getInitials(appt.patientName)}</div>
                    <div>
                      <div className="patient-name">{appt.patientName}</div>
                      <div className="patient-meta">Patient</div>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="doctor-appt-details">
                    <div className="detail-item">
                      <Clock size={13} />
                      Slot: <strong>{appt.timeSlot}</strong>
                    </div>
                    <div className="detail-item">
                      {appt.visitType === 'video' ? <Video size={13} /> : <User size={13} />}
                      {appt.visitType === 'video' ? 'Video Consultation' : 'In-Person Visit'}
                    </div>
                  </div>

                  {/* Progress dots */}
                  <div className="status-flow" style={{ marginTop: '0.9rem' }}>
                    {STATUS_ORDER.map((s, i) => (
                      <span
                        key={s}
                        className={`status-flow-step${i < stepIndex ? ' done' : ''}${i === stepIndex ? ' current' : ''}`}
                        title={STATUS_LABEL[s]}
                      />
                    ))}
                  </div>
                </div>

                {/* Card footer */}
                <div className="doctor-appt-footer">
                  {isCompleted ? (
                    <span className="appt-completed-badge">
                      <CheckCircle size={14} />
                      Visit Completed
                    </span>
                  ) : (
                    <>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        Step {stepIndex + 1} of {STATUS_ORDER.length}
                      </span>
                      <button
                        className="btn-advance"
                        onClick={() => advanceStatus(appt._id)}
                      >
                        {NEXT_ACTION_ICON[appt.status]}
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
