// AppointmentCard is a PRESENTATIONAL component.
// It only displays data passed via props and calls onCancel when the user clicks Cancel.
// It NEVER fetches data or calls the API itself.

// Colour map for status pill badges
// Each status key maps to a CSS class defined in index.css
const STATUS_COLOURS = {
  'booked':          'badge-blue',
  'checked-in':      'badge-teal',
  'in-consultation': 'badge-orange',
  'completed':       'badge-green',
  'cancelled':       'badge-grey',
};

// Helper: format an ISO date string as DD/MM/YYYY
function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  // padStart ensures single-digit days/months get a leading zero
  const day   = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0'); // months are 0-indexed
  const year  = d.getFullYear();
  return `${day}/${month}/${year}`;
}

function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  // Look up the badge CSS class for this appointment's status
  const badgeClass = STATUS_COLOURS[status] || 'badge-grey';

  return (
    <div className="appointment-card">
      {/* Top row: appointment number + status badge */}
      <div className="card-header">
        <span className="appt-no">#{appointmentNo}</span>

        {/* Coloured pill showing current status */}
        <span className={`status-badge ${badgeClass}`}>
          {status}
        </span>

        {/* VIDEO tag – shown ONLY when visitType is 'video' */}
        {visitType === 'video' && (
          <span className="video-tag">VIDEO</span>
        )}
      </div>

      {/* Appointment details */}
      <div className="card-body">
        <p><strong>Doctor:</strong> {doctorName}</p>
        <p><strong>Date:</strong> {formatDate(date)}</p>
        <p><strong>Time:</strong> {timeSlot}</p>
        <p><strong>Visit Type:</strong> {visitType}</p>
        <p><strong>Fee:</strong> ₹{fee}</p>
      </div>

      {/* Cancel button – shown ONLY when status is 'booked' */}
      {status === 'booked' && (
        <div className="card-footer">
          <button
            className="btn-cancel"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel Appointment
          </button>
        </div>
      )}
    </div>
  );
}

export default AppointmentCard;
