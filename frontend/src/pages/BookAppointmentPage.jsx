import { useState, useEffect } from 'react';
import {
  Stethoscope, Calendar, Clock, Video, User,
  IndianRupee, CheckCircle, AlertCircle, Info,
  Tag, ChevronDown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL;

const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30',
];

// Fee rule (exam spec):
//   in-person → doctor's consultationFee
//   video     → 80% of consultationFee, rounded to nearest rupee
// NOT stored in state – derived during render.
function computeFee(doctor, visitType) {
  if (!doctor) return null;
  return visitType === 'video'
    ? Math.round(doctor.consultationFee * 0.8)
    : doctor.consultationFee;
}

function BookAppointmentPage() {
  const { token } = useAuth();

  // ── Controlled form fields ─────────────────────────────────────────────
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

  // ── Fetch doctor list once on mount ───────────────────────────────────
  useEffect(() => {
    async function fetchDoctors() {
      try {
        const res = await fetch(`${API}/api/v1/doctors`);
        if (!res.ok) throw new Error('Could not load doctors');
        const data = await res.json();
        setDoctors(data.doctors);
      } catch {
        setDoctorsError('Could not load doctor list. Please refresh the page.');
      } finally {
        setLoadingDoctors(false);
      }
    }
    fetchDoctors();
  }, []);

  // ── Derived values ────────────────────────────────────────────────────
  const selectedDoctor = doctors.find((d) => d._id === doctorId) || null;
  const payableFee     = computeFee(selectedDoctor, visitType); // derived during render

  // ── Form submission ────────────────────────────────────────────────────
  async function handleSubmit(e) {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');
    setSubmitting(true);

    try {
      const res = await fetch(`${API}/api/v1/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ doctorId, date, timeSlot, visitType }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Booking failed. Please try again.');

      setSuccessMsg(
        `Appointment confirmed! Your appointment number is ${data.appointment.appointmentNo}`
      );
      // Reset form
      setDoctorId('');
      setDate('');
      setTimeSlot('');
      setVisitType('in-person');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="page-wrapper">
      {/* Page header */}
      <div className="page-header">
        <h1>Book an Appointment</h1>
        <p>Schedule a consultation with one of our specialists.</p>
      </div>

      <div className="booking-layout">

        {/* ── Left: booking form ── */}
        <div className="booking-form-card">
          <div className="booking-form-card-header">
            <h2>Appointment Details</h2>
            <p>Fill in all fields to confirm your booking.</p>
          </div>

          <div className="booking-form-body">
            {/* Feedback */}
            {successMsg && (
              <div className="alert alert-success">
                <CheckCircle size={15} style={{ flexShrink: 0 }} />
                {successMsg}
              </div>
            )}
            {errorMsg && (
              <div className="alert alert-error">
                <AlertCircle size={15} style={{ flexShrink: 0 }} />
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit}>

              {/* Doctor selector */}
              <div className="form-group">
                <label className="form-label" htmlFor="doctor">
                  Select Doctor
                </label>

                {loadingDoctors && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.65rem 0.9rem', border: '1.5px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--surface-alt)' }}>
                    <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
                    <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Loading doctors…</span>
                  </div>
                )}

                {doctorsError && (
                  <div className="alert alert-error" style={{ marginBottom: 0 }}>
                    <AlertCircle size={14} style={{ flexShrink: 0 }} />
                    {doctorsError}
                  </div>
                )}

                {!loadingDoctors && !doctorsError && (
                  <div style={{ position: 'relative' }}>
                    <select
                      id="doctor"
                      className="form-control"
                      style={{ paddingLeft: '2.4rem', paddingRight: '2.4rem' }}
                      value={doctorId}
                      onChange={(e) => setDoctorId(e.target.value)}
                      required
                    >
                      <option value="">— Choose a doctor —</option>
                      {doctors
                        .filter((d) => d.isAvailable)
                        .map((d) => (
                          <option key={d._id} value={d._id}>
                            {d.name} · {d.specialization} (₹{d.consultationFee})
                          </option>
                        ))}
                    </select>
                    <Stethoscope size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)', pointerEvents: 'none' }} />
                    <ChevronDown size={15} style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)', pointerEvents: 'none' }} />
                  </div>
                )}
              </div>

              {/* Date */}
              <div className="form-group">
                <label className="form-label" htmlFor="date">Appointment Date</label>
                <div className="form-control-icon">
                  <Calendar size={15} className="input-icon" />
                  <input
                    id="date"
                    type="date"
                    className="form-control"
                    value={date}
                    min={today}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Time slot */}
              <div className="form-group">
                <label className="form-label" htmlFor="timeSlot">Time Slot</label>
                <div style={{ position: 'relative' }}>
                  <select
                    id="timeSlot"
                    className="form-control"
                    style={{ paddingLeft: '2.4rem', paddingRight: '2.4rem' }}
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    required
                  >
                    <option value="">— Choose a time slot —</option>
                    {TIME_SLOTS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <Clock size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)', pointerEvents: 'none' }} />
                  <ChevronDown size={15} style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)', pointerEvents: 'none' }} />
                </div>
              </div>

              {/* Visit type */}
              <div className="form-group">
                <label className="form-label">Visit Type</label>
                <div className="radio-group">
                  <label className={`radio-option${visitType === 'in-person' ? ' selected' : ''}`}>
                    <input
                      type="radio"
                      value="in-person"
                      checked={visitType === 'in-person'}
                      onChange={(e) => setVisitType(e.target.value)}
                    />
                    <User size={15} />
                    In-Person
                  </label>
                  <label className={`radio-option${visitType === 'video' ? ' selected' : ''}`}>
                    <input
                      type="radio"
                      value="video"
                      checked={visitType === 'video'}
                      onChange={(e) => setVisitType(e.target.value)}
                    />
                    <Video size={15} />
                    Video Consult
                  </label>
                </div>
              </div>

              <button
                type="submit"
                className="btn-primary"
                style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem', padding: '0.75rem' }}
                disabled={submitting || loadingDoctors}
              >
                {submitting ? (
                  <>
                    <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2, borderTopColor: '#fff', borderColor: 'rgba(255,255,255,0.3)' }} />
                    Confirming…
                  </>
                ) : (
                  <>
                    <CheckCircle size={16} />
                    Confirm Booking
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* ── Right: sidebar ── */}
        <div className="booking-sidebar">

          {/* Doctor info – shown when a doctor is selected */}
          {selectedDoctor ? (
            <div className="doctor-info-card">
              <div className="doctor-info-header">
                <h3>Selected Doctor</h3>
                <div className="doctor-name">{selectedDoctor.name}</div>
                <div className="doctor-spec">{selectedDoctor.specialization}</div>
              </div>
              <div className="doctor-info-body">
                <div className="doctor-info-row">
                  <span className="doctor-info-row-label">Status</span>
                  <span className="doctor-availability-dot">
                    <span className="avail-dot" />
                    Available
                  </span>
                </div>
                <div className="doctor-info-row">
                  <span className="doctor-info-row-label">In-Person Fee</span>
                  <span className="doctor-info-row-value">₹{selectedDoctor.consultationFee}</span>
                </div>
                <div className="doctor-info-row">
                  <span className="doctor-info-row-label">Video Fee</span>
                  <span className="doctor-info-row-value">₹{Math.round(selectedDoctor.consultationFee * 0.8)}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="doctor-info-card">
              <div className="doctor-info-header">
                <h3>Selected Doctor</h3>
                <div className="doctor-name" style={{ color: 'rgba(255,255,255,0.45)', fontStyle: 'italic', fontWeight: 400, fontSize: '0.9rem' }}>
                  No doctor selected
                </div>
              </div>
              <div className="doctor-info-body" style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Select a doctor from the form to see their details and fees.
              </div>
            </div>
          )}

          {/* Fee summary – shown when both doctor and date/time picked */}
          {payableFee !== null && (
            <div className="fee-summary-card">
              <h3>Payable Fee</h3>
              <div className="fee-amount">
                <span>₹</span>{payableFee}
              </div>
              {visitType === 'video' && (
                <div className="fee-discount-badge">
                  <Tag size={10} />
                  20% video discount applied
                </div>
              )}
              <div className="fee-note" style={{ marginTop: '0.6rem' }}>
                <IndianRupee size={12} />
                {visitType === 'video' ? 'Video consultation rate' : 'Standard consultation rate'}
              </div>
            </div>
          )}

          {/* Info box */}
          <div className="booking-info-card">
            <h4><Info size={13} /> Booking Policy</h4>
            <ul>
              <li>Appointments can be cancelled if status is "Booked".</li>
              <li>Video calls attract a 20% discount.</li>
              <li>Slots are available 09:00 – 12:30.</li>
              <li>Arrive 10 minutes before your slot.</li>
            </ul>
          </div>

        </div>
      </div>
    </div>
  );
}

export default BookAppointmentPage;
