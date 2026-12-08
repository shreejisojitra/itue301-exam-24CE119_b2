// AdminDashboard – lazy-loaded via React.lazy + Suspense in App.jsx.
// Accessible only to users with role 'admin'.
// Tabs: Overview | Doctors | Patients | Appointments

import { useState, useEffect, useCallback } from 'react';
import {
  Users, Stethoscope, Calendar, Activity,
  CheckCircle, XCircle, AlertCircle, RefreshCw,
  PlusCircle, Pencil, Trash2, ToggleLeft, ToggleRight,
  X, IndianRupee, Phone, Mail, User,
  ClipboardList, BarChart3, Video,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const API = import.meta.env.VITE_API_URL;

const SPECIALIZATIONS = [
  'Cardiology','Dermatology','Neurology','Orthopedics',
  'Pediatrics','Psychiatry','Radiology','General Medicine',
  'ENT','Ophthalmology','Gynecology','Urology',
  'Oncology','Endocrinology','Nephrology','Pulmonology',
];

const STATUS_BADGE = {
  'booked':          'badge-booked',
  'checked-in':      'badge-checkedin',
  'in-consultation': 'badge-inconsultation',
  'completed':       'badge-completed',
  'cancelled':       'badge-cancelled',
};

const STATUS_LABEL = {
  'booked':          'Booked',
  'checked-in':      'Checked In',
  'in-consultation': 'In Consultation',
  'completed':       'Completed',
  'cancelled':       'Cancelled',
};

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

// ── Reusable modal wrapper ────────────────────────────────────────────────────
function Modal({ title, onClose, children }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="modal-close-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ icon, value, label, colorClass }) {
  return (
    <div className="stat-card">
      <div className={`stat-card-icon ${colorClass}`}>{icon}</div>
      <div className="stat-card-value">{value ?? '—'}</div>
      <div className="stat-card-label">{label}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────
function AdminDashboard() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');

  // Data state
  const [stats,        setStats]        = useState(null);
  const [doctors,      setDoctors]      = useState([]);
  const [patients,     setPatients]     = useState([]);
  const [appointments, setAppointments] = useState([]);

  // Loading / error per section
  const [loadingStats,   setLoadingStats]   = useState(true);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadingPat,     setLoadingPat]     = useState(true);
  const [loadingAppts,   setLoadingAppts]   = useState(true);
  const [errorStats,     setErrorStats]     = useState('');
  const [errorDoctors,   setErrorDoctors]   = useState('');
  const [errorPat,       setErrorPat]       = useState('');
  const [errorAppts,     setErrorAppts]     = useState('');

  // Doctor modal state
  const [showDoctorModal, setShowDoctorModal] = useState(false);
  const [editingDoctor,   setEditingDoctor]   = useState(null); // null = add, obj = edit
  const [doctorForm,      setDoctorForm]      = useState({
    name: '', email: '', password: '', phone: '',
    specialization: '', consultationFee: '',
  });
  const [doctorFormError,   setDoctorFormError]   = useState('');
  const [doctorFormLoading, setDoctorFormLoading] = useState(false);

  // Delete confirm
  const [deletingId, setDeletingId] = useState(null);

  // ── Helpers ───────────────────────────────────────────────────────────────
  function authHeader() {
    return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  }

  async function apiFetch(path, opts = {}) {
    const res = await fetch(`${API}${path}`, {
      ...opts,
      headers: { ...authHeader(), ...(opts.headers || {}) },
    });
    if (res.status === 401) { logout(); navigate('/'); return null; }
    return res;
  }

  // ── Fetch functions ───────────────────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    setLoadingStats(true); setErrorStats('');
    try {
      const res = await apiFetch('/api/v1/admin/stats');
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setStats(data.stats);
    } catch (e) { setErrorStats(e.message || 'Failed to load stats.'); }
    finally { setLoadingStats(false); }
  }, [token]);

  const fetchDoctors = useCallback(async () => {
    setLoadingDoctors(true); setErrorDoctors('');
    try {
      const res = await apiFetch('/api/v1/admin/doctors');
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setDoctors(data.doctors);
    } catch (e) { setErrorDoctors(e.message || 'Failed to load doctors.'); }
    finally { setLoadingDoctors(false); }
  }, [token]);

  const fetchPatients = useCallback(async () => {
    setLoadingPat(true); setErrorPat('');
    try {
      const res = await apiFetch('/api/v1/admin/patients');
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setPatients(data.patients);
    } catch (e) { setErrorPat(e.message || 'Failed to load patients.'); }
    finally { setLoadingPat(false); }
  }, [token]);

  const fetchAppointments = useCallback(async () => {
    setLoadingAppts(true); setErrorAppts('');
    try {
      const res = await apiFetch('/api/v1/admin/appointments');
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setAppointments(data.appointments);
    } catch (e) { setErrorAppts(e.message || 'Failed to load appointments.'); }
    finally { setLoadingAppts(false); }
  }, [token]);

  // Fetch all on mount
  useEffect(() => {
    fetchStats();
    fetchDoctors();
    fetchPatients();
    fetchAppointments();
  }, [fetchStats, fetchDoctors, fetchPatients, fetchAppointments]);

  // ── Doctor CRUD ───────────────────────────────────────────────────────────
  function openAddDoctor() {
    setEditingDoctor(null);
    setDoctorForm({ name: '', email: '', password: '', phone: '', specialization: '', consultationFee: '' });
    setDoctorFormError('');
    setShowDoctorModal(true);
  }

  function openEditDoctor(doc) {
    setEditingDoctor(doc);
    setDoctorForm({
      name:            doc.name || '',
      email:           doc.userId?.email || '',
      password:        '',
      phone:           doc.userId?.phone || '',
      specialization:  doc.specialization || '',
      consultationFee: doc.consultationFee || '',
    });
    setDoctorFormError('');
    setShowDoctorModal(true);
  }

  async function handleDoctorFormSubmit(e) {
    e.preventDefault();
    setDoctorFormError('');
    setDoctorFormLoading(true);
    try {
      if (editingDoctor) {
        // PATCH – edit existing
        const body = {
          name:            doctorForm.name,
          specialization:  doctorForm.specialization,
          consultationFee: Number(doctorForm.consultationFee),
        };
        const res = await apiFetch(`/api/v1/admin/doctors/${editingDoctor._id}`, {
          method: 'PATCH',
          body:   JSON.stringify(body),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message);
        setDoctors((prev) => prev.map((d) => d._id === editingDoctor._id ? { ...d, ...data.doctor } : d));
      } else {
        // POST – add new
        if (!doctorForm.password) throw new Error('Password is required for new doctor.');
        const res = await apiFetch('/api/v1/admin/doctors', {
          method: 'POST',
          body:   JSON.stringify({
            name:            doctorForm.name,
            email:           doctorForm.email,
            password:        doctorForm.password,
            phone:           doctorForm.phone,
            specialization:  doctorForm.specialization,
            consultationFee: Number(doctorForm.consultationFee),
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message);
        // Refresh full list so userId is populated
        fetchDoctors();
        fetchStats();
      }
      setShowDoctorModal(false);
    } catch (err) {
      setDoctorFormError(err.message);
    } finally {
      setDoctorFormLoading(false);
    }
  }

  async function handleDeleteDoctor(id) {
    setDeletingId(id);
    try {
      const res = await apiFetch(`/api/v1/admin/doctors/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setDoctors((prev) => prev.filter((d) => d._id !== id));
      fetchStats();
    } catch (err) {
      alert(err.message || 'Delete failed.');
    } finally {
      setDeletingId(null);
    }
  }

  async function handleToggleAvail(doc) {
    try {
      const res = await apiFetch(`/api/v1/admin/doctors/${doc._id}`, {
        method: 'PATCH',
        body:   JSON.stringify({ isAvailable: !doc.isAvailable }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setDoctors((prev) => prev.map((d) => d._id === doc._id ? { ...d, isAvailable: data.doctor.isAvailable } : d));
    } catch (err) {
      alert(err.message || 'Toggle failed.');
    }
  }

  // ── Tabs config ───────────────────────────────────────────────────────────
  const TABS = [
    { id: 'overview',     label: 'Overview',     icon: <BarChart3 size={15} /> },
    { id: 'doctors',      label: 'Doctors',      icon: <Stethoscope size={15} /> },
    { id: 'patients',     label: 'Patients',     icon: <Users size={15} /> },
    { id: 'appointments', label: 'Appointments', icon: <ClipboardList size={15} /> },
  ];

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="page-wrapper">

      {/* Page header */}
      <div className="page-header">
        <h1>Admin Dashboard</h1>
        <p>Clinic-wide management — doctors, patients, and appointments.</p>
      </div>

      {/* Tab bar */}
      <div className="admin-tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`admin-tab-btn${activeTab === t.id ? ' active' : ''}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.icon}{t.label}
          </button>
        ))}
      </div>

      {/* ══════════════════════════════════════════
          TAB: OVERVIEW
      ══════════════════════════════════════════ */}
      {activeTab === 'overview' && (
        <div>
          {errorStats && (
            <div className="alert alert-error">
              <AlertCircle size={15} /> {errorStats}
              <button className="btn-outline" style={{ marginLeft: 'auto', padding: '0.3rem 0.75rem', fontSize: '0.8rem' }} onClick={fetchStats}>
                <RefreshCw size={13} /> Retry
              </button>
            </div>
          )}

          {/* Stat cards */}
          <div className="doctor-stats-row" style={{ marginBottom: '1.75rem' }}>
            <StatCard icon={<Users size={18} />}       value={loadingStats ? '…' : stats?.totalPatients}     label="Total Patients"      colorClass="navy" />
            <StatCard icon={<Stethoscope size={18} />} value={loadingStats ? '…' : stats?.totalDoctors}      label="Total Doctors"       colorClass="teal" />
            <StatCard icon={<Calendar size={18} />}    value={loadingStats ? '…' : stats?.totalAppointments} label="Total Appointments"  colorClass="orange" />
            <StatCard icon={<CheckCircle size={18} />} value={loadingStats ? '…' : stats?.completedCount}    label="Completed"           colorClass="green" />
            <StatCard icon={<Activity size={18} />}    value={loadingStats ? '…' : stats?.bookedCount}       label="Active Bookings"     colorClass="navy" />
            <StatCard icon={<XCircle size={18} />}     value={loadingStats ? '…' : stats?.cancelledCount}    label="Cancelled"           colorClass="orange" />
          </div>

          {/* Quick doctor availability table */}
          <div className="admin-section-card">
            <div className="admin-section-header">
              <h3><Stethoscope size={16} /> Doctor Availability</h3>
            </div>
            {loadingDoctors ? (
              <div className="admin-table-loading">Loading…</div>
            ) : (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Doctor</th>
                    <th>Specialization</th>
                    <th>Fee</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.map((d) => (
                    <tr key={d._id}>
                      <td><strong>{d.name}</strong></td>
                      <td>{d.specialization}</td>
                      <td>₹{d.consultationFee}</td>
                      <td>
                        <span className={`status-badge ${d.isAvailable ? 'badge-completed' : 'badge-cancelled'}`}>
                          {d.isAvailable ? 'Available' : 'Unavailable'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          TAB: DOCTORS
      ══════════════════════════════════════════ */}
      {activeTab === 'doctors' && (
        <div>
          <div className="admin-section-header" style={{ marginBottom: '1rem' }}>
            <h3><Stethoscope size={16} /> Doctors ({doctors.length})</h3>
            <button className="btn-primary" onClick={openAddDoctor}>
              <PlusCircle size={15} /> Add Doctor
            </button>
          </div>

          {errorDoctors && (
            <div className="alert alert-error">
              <AlertCircle size={15} /> {errorDoctors}
              <button className="btn-outline" style={{ marginLeft: 'auto', padding: '0.3rem 0.75rem', fontSize: '0.8rem' }} onClick={fetchDoctors}>
                <RefreshCw size={13} /> Retry
              </button>
            </div>
          )}

          {loadingDoctors ? (
            <div className="admin-table-loading">Loading doctors…</div>
          ) : doctors.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><Stethoscope size={26} /></div>
              <h3>No doctors found</h3>
              <p>Add a doctor to get started.</p>
            </div>
          ) : (
            <div className="admin-section-card">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Specialization</th>
                    <th>Fee</th>
                    <th>Email</th>
                    <th>Availability</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.map((doc) => (
                    <tr key={doc._id}>
                      <td><strong>{doc.name}</strong></td>
                      <td>{doc.specialization}</td>
                      <td>₹{doc.consultationFee}</td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {doc.userId?.email || <span style={{ color: 'var(--text-light)', fontStyle: 'italic' }}>No login account</span>}
                      </td>
                      <td>
                        <button
                          className={`avail-toggle-cell ${doc.isAvailable ? 'avail-cell-on' : 'avail-cell-off'}`}
                          onClick={() => handleToggleAvail(doc)}
                          title="Toggle availability"
                        >
                          {doc.isAvailable ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                          {doc.isAvailable ? 'Available' : 'Unavailable'}
                        </button>
                      </td>
                      <td>
                        <div className="admin-action-btns">
                          <button className="btn-action-edit" onClick={() => openEditDoctor(doc)} title="Edit">
                            <Pencil size={13} />
                          </button>
                          <button
                            className="btn-action-delete"
                            onClick={() => handleDeleteDoctor(doc._id)}
                            disabled={deletingId === doc._id}
                            title="Delete"
                          >
                            {deletingId === doc._id
                              ? <span className="spinner" style={{ width: 13, height: 13, borderWidth: 2 }} />
                              : <Trash2 size={13} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════
          TAB: PATIENTS
      ══════════════════════════════════════════ */}
      {activeTab === 'patients' && (
        <div>
          <div className="admin-section-header" style={{ marginBottom: '1rem' }}>
            <h3><Users size={16} /> Registered Patients ({patients.length})</h3>
          </div>

          {errorPat && (
            <div className="alert alert-error">
              <AlertCircle size={15} /> {errorPat}
              <button className="btn-outline" style={{ marginLeft: 'auto', padding: '0.3rem 0.75rem', fontSize: '0.8rem' }} onClick={fetchPatients}>
                <RefreshCw size={13} /> Retry
              </button>
            </div>
          )}

          {loadingPat ? (
            <div className="admin-table-loading">Loading patients…</div>
          ) : patients.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><Users size={26} /></div>
              <h3>No patients yet</h3>
              <p>Patients will appear here after they register.</p>
            </div>
          ) : (
            <div className="admin-section-card">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Registered</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map((p, i) => (
                    <tr key={p._id}>
                      <td style={{ color: 'var(--text-light)', fontSize: '0.8rem' }}>{i + 1}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          <div className="patient-avatar" style={{ width: 32, height: 32, fontSize: '0.75rem' }}>
                            {p.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                          </div>
                          <strong>{p.name}</strong>
                        </div>
                      </td>
                      <td style={{ fontSize: '0.85rem' }}>{p.email}</td>
                      <td style={{ fontSize: '0.85rem' }}>{p.phone}</td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {new Date(p.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════
          TAB: APPOINTMENTS
      ══════════════════════════════════════════ */}
      {activeTab === 'appointments' && (
        <div>
          <div className="admin-section-header" style={{ marginBottom: '1rem' }}>
            <h3><ClipboardList size={16} /> All Appointments ({appointments.length})</h3>
            <button className="btn-outline" onClick={fetchAppointments} style={{ gap: '0.4rem' }}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          {errorAppts && (
            <div className="alert alert-error">
              <AlertCircle size={15} /> {errorAppts}
            </div>
          )}

          {loadingAppts ? (
            <div className="admin-table-loading">Loading appointments…</div>
          ) : appointments.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><Calendar size={26} /></div>
              <h3>No appointments yet</h3>
              <p>Appointments will appear here after patients book.</p>
            </div>
          ) : (
            <div className="admin-section-card">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Appt No.</th>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Date</th>
                    <th>Slot</th>
                    <th>Type</th>
                    <th>Fee</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((a) => (
                    <tr key={a._id}>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        #{a.appointmentNo}
                      </td>
                      <td><strong>{a.patientId?.name || '—'}</strong></td>
                      <td style={{ fontSize: '0.85rem' }}>{a.doctorId?.name || '—'}</td>
                      <td style={{ fontSize: '0.85rem' }}>{formatDate(a.date)}</td>
                      <td style={{ fontSize: '0.85rem' }}>{a.timeSlot}</td>
                      <td>
                        {a.visitType === 'video' ? (
                          <span className="visit-tag visit-tag-video"><Video size={10} />Video</span>
                        ) : (
                          <span className="visit-tag visit-tag-inperson"><User size={10} />In-Person</span>
                        )}
                      </td>
                      <td style={{ fontWeight: 600 }}>₹{a.fee}</td>
                      <td>
                        <span className={`status-badge ${STATUS_BADGE[a.status] || 'badge-grey'}`}>
                          {STATUS_LABEL[a.status] || a.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════
          DOCTOR ADD / EDIT MODAL
      ══════════════════════════════════════════ */}
      {showDoctorModal && (
        <Modal
          title={editingDoctor ? 'Edit Doctor' : 'Add New Doctor'}
          onClose={() => setShowDoctorModal(false)}
        >
          {doctorFormError && (
            <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
              <AlertCircle size={14} /> {doctorFormError}
            </div>
          )}

          <form onSubmit={handleDoctorFormSubmit}>
            {/* Name */}
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                className="form-control"
                placeholder="Dr. First Last"
                value={doctorForm.name}
                onChange={(e) => setDoctorForm((p) => ({ ...p, name: e.target.value }))}
                required
              />
            </div>

            {/* Specialization */}
            <div className="form-group">
              <label className="form-label">Specialization</label>
              <select
                className="form-control"
                value={doctorForm.specialization}
                onChange={(e) => setDoctorForm((p) => ({ ...p, specialization: e.target.value }))}
                required
              >
                <option value="">— Select —</option>
                {SPECIALIZATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            {/* Consultation fee */}
            <div className="form-group">
              <label className="form-label">Consultation Fee (₹)</label>
              <input
                className="form-control"
                type="number"
                min={100} max={5000}
                placeholder="100 – 5000"
                value={doctorForm.consultationFee}
                onChange={(e) => setDoctorForm((p) => ({ ...p, consultationFee: e.target.value }))}
                required
              />
            </div>

            {/* Account fields – only for new doctor */}
            {!editingDoctor && (
              <>
                <div className="form-group">
                  <label className="form-label">Email (login)</label>
                  <input
                    className="form-control"
                    type="email"
                    placeholder="doctor@example.com"
                    value={doctorForm.email}
                    onChange={(e) => setDoctorForm((p) => ({ ...p, email: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <input
                    className="form-control"
                    type="password"
                    placeholder="Min 6 characters"
                    value={doctorForm.password}
                    onChange={(e) => setDoctorForm((p) => ({ ...p, password: e.target.value }))}
                    required
                    minLength={6}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    className="form-control"
                    type="tel"
                    placeholder="10-digit number"
                    value={doctorForm.phone}
                    onChange={(e) => setDoctorForm((p) => ({ ...p, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                    required
                    pattern="\d{10}"
                  />
                </div>
              </>
            )}

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
              <button type="button" className="btn-outline" onClick={() => setShowDoctorModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={doctorFormLoading}>
                {doctorFormLoading ? (
                  <><span className="spinner" style={{ width: 15, height: 15, borderWidth: 2 }} /> Saving…</>
                ) : (
                  <><CheckCircle size={15} /> {editingDoctor ? 'Save Changes' : 'Create Doctor'}</>
                )}
              </button>
            </div>
          </form>
        </Modal>
      )}

    </div>
  );
}

export default AdminDashboard;
