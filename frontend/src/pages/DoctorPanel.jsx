import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

// DoctorPanel – accessible only by users with role 'doctor'.
// This component is lazy-loaded via React.lazy + Suspense in App.jsx.
// That means it is loaded as a separate JS chunk only when /doctor is first visited.
//
// In Task 2, this panel will show the doctor's patient queue and
// allow status transitions: booked → checked-in → in-consultation → completed.

function DoctorPanel() {
  const { user } = useAuth();

  // Status transition order (exam spec)
  const STATUS_ORDER = ['booked', 'checked-in', 'in-consultation', 'completed'];

  // Sample patient queue for Task 1 UI placeholder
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
  ]);

  // Move appointment to next status (forward only)
  function advanceStatus(apptId) {
    setQueue((prev) =>
      prev.map((a) => {
        if (a._id !== apptId) return a;
        const currentIndex = STATUS_ORDER.indexOf(a.status);
        // If already at last status, do nothing
        if (currentIndex === STATUS_ORDER.length - 1) return a;
        return { ...a, status: STATUS_ORDER[currentIndex + 1] };
      })
    );
    // TODO (Task 2): call PATCH /api/v1/appointments/:id/status
  }

  return (
    <div className="page-container">
      <div className="doctor-panel-header">
        <h2>👨‍⚕️ Doctor Panel</h2>
        <p className="page-subtitle">
          Welcome, {user?.name || 'Doctor'}. Manage your patient queue below.
        </p>
      </div>

      {queue.length === 0 ? (
        <div className="empty-state">
          <p>No patients in queue today.</p>
        </div>
      ) : (
        <div className="cards-grid">
          {queue.map((appt) => (
            <div key={appt._id} className="appointment-card">
              <div className="card-header">
                <span className="appt-no">#{appt.appointmentNo}</span>
                <span className={`status-badge badge-${appt.status.replace('-', '')}`}>
                  {appt.status}
                </span>
                {appt.visitType === 'video' && (
                  <span className="video-tag">VIDEO</span>
                )}
              </div>
              <div className="card-body">
                <p><strong>Patient:</strong> {appt.patientName}</p>
                <p><strong>Time:</strong> {appt.timeSlot}</p>
                <p><strong>Visit:</strong> {appt.visitType}</p>
              </div>
              {/* Only show Advance button if not yet completed */}
              {appt.status !== 'completed' && (
                <div className="card-footer">
                  <button
                    className="btn-primary"
                    onClick={() => advanceStatus(appt._id)}
                  >
                    Move to Next Status
                  </button>
                </div>
              )}
              {appt.status === 'completed' && (
                <div className="card-footer">
                  <span className="completed-label">✅ Visit Completed</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default DoctorPanel;
