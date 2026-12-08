// AppointmentCard – presentational component.
// Displays one appointment; calls onCancel when the user clicks Cancel.
// Never fetches data or calls the API itself.

import { Calendar, Clock, Stethoscope, IndianRupee, Video, User, XCircle, CheckCircle } from 'lucide-react';

// Status → badge CSS class
const STATUS_BADGE = {
  'booked':          'badge-booked',
  'checked-in':      'badge-checkedin',
  'in-consultation': 'badge-inconsultation',
  'completed':       'badge-completed',
  'cancelled':       'badge-cancelled',
};

// Status → human-readable label
const STATUS_LABEL = {
  'booked':          'Booked',
  'checked-in':      'Checked In',
  'in-consultation': 'In Consultation',
  'completed':       'Completed',
  'cancelled':       'Cancelled',
};

// Status → step index (for the progress dots)
const STATUS_STEP = {
  'booked': 0,
  'checked-in': 1,
  'in-consultation': 2,
  'completed': 3,
  'cancelled': -1,
};

const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

function AppointmentCard({ appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel }) {
  const badgeClass = STATUS_BADGE[status] || 'badge-grey';
  const badgeLabel = STATUS_LABEL[status] || status;
  const currentStep = STATUS_STEP[status] ?? -1;
  const isCancelled = status === 'cancelled';

  return (
    <div className="appt-card">
      {/* Header row */}
      <div className="appt-card-header">
        <span className="appt-card-id">#{appointmentNo}</span>
        <div className="appt-card-badges">
          {/* VIDEO tag – shown ONLY when visitType is 'video' */}
          {visitType === 'video' && (
            <span className="visit-tag visit-tag-video">
              <Video size={10} />
              VIDEO
            </span>
          )}
          {/* Status badge */}
          <span className={`status-badge ${badgeClass}`}>
            {badgeLabel}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="appt-card-body">
        {/* Doctor */}
        <div className="appt-detail-row">
          <Stethoscope size={14} className="detail-icon" />
          <span className="appt-detail-label">Doctor</span>
          <span className="appt-detail-value">{doctorName}</span>
        </div>

        {/* Date */}
        <div className="appt-detail-row">
          <Calendar size={14} className="detail-icon" />
          <span className="appt-detail-label">Date</span>
          <span className="appt-detail-value">{formatDate(date)}</span>
        </div>

        {/* Time */}
        <div className="appt-detail-row">
          <Clock size={14} className="detail-icon" />
          <span className="appt-detail-label">Time</span>
          <span className="appt-detail-value">{timeSlot}</span>
        </div>

        {/* Visit Type */}
        <div className="appt-detail-row">
          {visitType === 'video' ? <Video size={14} className="detail-icon" /> : <User size={14} className="detail-icon" />}
          <span className="appt-detail-label">Visit Type</span>
          <span className="appt-detail-value">{visitType}</span>
        </div>

        {/* Fee */}
        <div className="appt-detail-row">
          <IndianRupee size={14} className="detail-icon" />
          <span className="appt-detail-label">Fee</span>
          <span className="appt-detail-value appt-fee">₹{fee}</span>
        </div>

        {/* Progress dots – skip for cancelled */}
        {!isCancelled && (
          <div className="status-flow" style={{ marginTop: '0.75rem' }}>
            {STATUS_FLOW.map((s, i) => (
              <span
                key={s}
                className={`status-flow-step${i < currentStep ? ' done' : ''}${i === currentStep ? ' current' : ''}`}
                title={STATUS_LABEL[s]}
              />
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      {status === 'booked' && (
        <div className="appt-card-footer">
          <button className="btn-danger" onClick={() => onCancel(appointmentNo)}>
            <XCircle size={14} />
            Cancel Appointment
          </button>
        </div>
      )}

      {status === 'completed' && (
        <div className="appt-card-footer">
          <span className="appt-completed-badge">
            <CheckCircle size={14} />
            Visit Completed
          </span>
        </div>
      )}
    </div>
  );
}

export default AppointmentCard;
