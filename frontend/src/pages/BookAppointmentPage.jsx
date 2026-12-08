import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

// Base URL from Vite environment variable (set in .env)
const API = import.meta.env.VITE_API_URL;

// All 8 allowed time slots from the exam specification
const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30',
];

// Fee rule (exam spec):
//   in-person → doctor's consultationFee (full price)
//   video     → 80% of consultationFee, rounded to nearest rupee
// IMPORTANT: this function is called DURING RENDER, not stored in state
function computeFee(doctor, visitType) {
  if (!doctor) return null;
  if (visitType === 'video') {
    return Math.round(doctor.consultationFee * 0.8);
  }
  return doctor.consultationFee;
}

function BookAppointmentPage() {
  const { token } = useAuth();

  // ── Controlled form inputs (one useState per field) ────────────────────
  const [doctorId,  setDoctorId]  = useState('');
  const [date,      setDate]      = useState('');
  const [timeSlot,  setTimeSlot]  = useState('');
  const [visitType, setVisitType] = useState('in-person');

  // ── Doctor list state ──────────────────────────────────────────────────
  const [doctors,        setDoctors]        = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError,   setDoctorsError]   = useState('');

  // ── Submission feedback ────────────────────────────────────────────────
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg,   setErrorMsg]   = useState('');

  // ── Fetch doctor list from real API on mount ───────────────────────────
  // GET /api/v1/doctors is a public endpoint (no token required)
  useEffect(() => {
    async function fetchDoctors() {
      try {
        const res = await fetch(`${API}/api/v1/doctors`);
        if (!res.ok) throw new Error('Could not load doctors');
        const data = await res.json();
        // Backend returns { doctors: [...] }
        setDoctors(data.doctors);
      } catch (err) {
        setDoctorsError('Could not load doctor list. Please refresh the page.');
      } finally {
        setLoadingDoctors(false);
      }
    }
    fetchDoctors();
  }, []); // empty array → runs once when the component mounts

  // ── Derived values (not stored in state) ──────────────────────────────
  // Find the full doctor object for the currently selected doctorId
  const selectedDoctor = doctors.find((d) => d._id === doctorId) || null;

  // Payable fee is DERIVED DURING RENDER from selectedDoctor + visitType.
  // The exam explicitly says: do NOT store the fee in a separate state variable.
  const payableFee = computeFee(selectedDoctor, visitType);

  // ── Form submission → POST /api/v1/appointments ────────────────────────
  async function handleSubmit(e) {
    e.preventDefault(); // prevent full-page browser reload
    setSuccessMsg('');
    setErrorMsg('');
    setSubmitting(true);

    try {
      const res = await fetch(`${API}/api/v1/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // JWT Bearer token so the backend knows this is a logged-in patient
          Authorization: `Bearer ${token}`,
        },
        // Send only the fields the backend needs; fee is computed server-side
        body: JSON.stringify({ doctorId, date, timeSlot, visitType }),
      });

      const data = await res.json();

      if (!res.ok) {
        // Show the server's error message (e.g. "Slot already taken" = 409)
        throw new Error(data.message || 'Booking failed. Please try again.');
      }

      // Success: show the appointmentNo returned by the server
      setSuccessMsg(
        `✅ Appointment booked! Your appointment number is ${data.appointment.appointmentNo}`
      );

      // Reset all form fields after a successful booking
      setDoctorId('');
      setDate('');
      setTimeSlot('');
      setVisitType('in-person');
    } catch (err) {
      // Display whatever message the server sent (slot conflict, validation, etc.)
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  // Minimum selectable date is today (browser-level guard against past bookings)
  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="page-container">
      <div className="form-card">
        <h2>Book an Appointment</h2>
        <p className="page-subtitle">
          Fill in the details below to schedule your visit.
        </p>

        {/* ── Feedback messages ── */}
        {successMsg && <div className="alert alert-success">{successMsg}</div>}
        {errorMsg   && <div className="alert alert-error">{errorMsg}</div>}

        <form onSubmit={handleSubmit} className="booking-form">

          {/* ── Doctor selector ── */}
          <div className="form-group">
            <label htmlFor="doctor">Select Doctor</label>

            {loadingDoctors && <p className="loading-inline">Loading doctors…</p>}

            {doctorsError && (
              <p className="text-error">{doctorsError}</p>
            )}

            {!loadingDoctors && !doctorsError && (
              <select
                id="doctor"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                <option value="">-- Choose a doctor --</option>
                {doctors
                  .filter((d) => d.isAvailable) // hide unavailable doctors
                  .map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} – {d.specialization} (₹{d.consultationFee})
                    </option>
                  ))}
              </select>
            )}
          </div>

          {/* ── Date picker ── */}
          <div className="form-group">
            <label htmlFor="date">Appointment Date</label>
            <input
              id="date"
              type="date"
              value={date}
              min={today}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          {/* ── Time slot ── */}
          <div className="form-group">
            <label htmlFor="timeSlot">Time Slot</label>
            <select
              id="timeSlot"
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              required
            >
              <option value="">-- Choose a time slot --</option>
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>{slot}</option>
              ))}
            </select>
          </div>

          {/* ── Visit type ── */}
          <div className="form-group">
            <label>Visit Type</label>
            <div className="radio-group">
              <label className="radio-label">
                <input
                  type="radio"
                  value="in-person"
                  checked={visitType === 'in-person'}
                  onChange={(e) => setVisitType(e.target.value)}
                />
                In-Person
              </label>
              <label className="radio-label">
                <input
                  type="radio"
                  value="video"
                  checked={visitType === 'video'}
                  onChange={(e) => setVisitType(e.target.value)}
                />
                Video Consultation
              </label>
            </div>
          </div>

          {/* ── Live payable fee ── */}
          {/* Derived during render – NOT from a state variable */}
          {payableFee !== null && (
            <div className="fee-display">
              <span>Payable Fee:</span>
              <strong> ₹{payableFee}</strong>
              {visitType === 'video' && (
                <span className="fee-note"> (20% video discount applied)</span>
              )}
            </div>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={submitting || loadingDoctors}
          >
            {submitting ? 'Booking…' : 'Confirm Booking'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default BookAppointmentPage;
