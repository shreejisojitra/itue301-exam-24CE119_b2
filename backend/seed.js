// seed.js – creates sample doctors, users (patient/doctor/admin), and appointments.
// Run once: node seed.js
// Safe to re-run: clears and re-inserts all collections.

require('dotenv').config();
const mongoose   = require('mongoose');
const Doctor     = require('./models/Doctor');
const User       = require('./models/User');
const Appointment = require('./models/Appointment');

// ── Doctors ───────────────────────────────────────────────────────────────────
const DOCTORS = [
  { name: 'Dr. Priya Sharma',   specialization: 'Cardiology',       consultationFee: 500,  isAvailable: true  },
  { name: 'Dr. Rahul Mehta',    specialization: 'Dermatology',      consultationFee: 400,  isAvailable: true  },
  { name: 'Dr. Anita Patel',    specialization: 'Neurology',        consultationFee: 800,  isAvailable: true  },
  { name: 'Dr. Suresh Kumar',   specialization: 'Orthopedics',      consultationFee: 600,  isAvailable: false },
  { name: 'Dr. Meena Joshi',    specialization: 'Pediatrics',       consultationFee: 350,  isAvailable: true  },
  { name: 'Dr. Vikram Nair',    specialization: 'General Medicine', consultationFee: 300,  isAvailable: true  },
];

// ── Extra patients (demo patient is handled separately below) ─────────────────
const EXTRA_PATIENTS = [
  { name: 'Arjun Kapoor',   email: 'arjun@demo.com',   password: 'pass123', phone: '9876500001' },
  { name: 'Sneha Reddy',    email: 'sneha@demo.com',    password: 'pass123', phone: '9876500002' },
  { name: 'Rohit Verma',    email: 'rohit@demo.com',    password: 'pass123', phone: '9876500003' },
  { name: 'Priya Das',      email: 'priya@demo.com',    password: 'pass123', phone: '9876500004' },
  { name: 'Kiran Shah',     email: 'kiran@demo.com',    password: 'pass123', phone: '9876500005' },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
let _apptCounter = 0;
function generateAppointmentNo() {
  _apptCounter += 1;
  return `MS${Date.now()}${String(_apptCounter).padStart(3, '0')}`;
}

function computeFee(consultationFee, visitType) {
  return visitType === 'video' ? Math.round(consultationFee * 0.8) : consultationFee;
}

/** Upsert a user: create if missing, re-set password if exists. */
async function upsertUser({ email, name, phone, password, role }) {
  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({ name, email, password, phone, role });
    console.log(`  ✅ Created ${role}: ${email} / ${password}`);
  } else {
    user.password = password;
    await user.save();
    console.log(`  ✔  Updated ${role}: ${email}`);
  }
  return user;
}

/** Build a UTC midnight Date for a relative day offset from today. */
function dateOffset(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

// ── Main seed function ────────────────────────────────────────────────────────
async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB\n');

  // ── 1. Clear all three collections ───────────────────────────────────────
  await Appointment.deleteMany({});
  await Doctor.deleteMany({});
  console.log('Cleared appointments and doctors collections.\n');

  // ── 2. Demo patient ───────────────────────────────────────────────────────
  console.log('[Patients]');
  const demoPatient = await upsertUser({
    name: 'Demo Patient', email: 'patient@demo.com',
    password: 'pass123', phone: '9876543211', role: 'patient',
  });

  // Extra patients
  const extraPatientDocs = [];
  for (const p of EXTRA_PATIENTS) {
    const doc = await upsertUser({ ...p, role: 'patient' });
    extraPatientDocs.push(doc);
  }
  const allPatients = [demoPatient, ...extraPatientDocs];

  // ── 3. Admin ──────────────────────────────────────────────────────────────
  console.log('\n[Admin]');
  await upsertUser({
    name: 'Admin User', email: 'admin@demo.com',
    password: 'pass123', phone: '9000000000', role: 'admin',
  });

  // ── 4. Demo doctor user ───────────────────────────────────────────────────
  console.log('\n[Doctor]');
  const demoDoctorUser = await upsertUser({
    name: 'Dr. Demo', email: 'doctor@demo.com',
    password: 'pass123', phone: '9876543210', role: 'doctor',
  });

  // ── 5. Insert doctors, link first to demo doctor account ─────────────────
  const doctorsWithUserId = DOCTORS.map((d, i) => ({
    ...d,
    userId: i === 0 ? demoDoctorUser._id : null,
  }));
  const insertedDoctors = await Doctor.insertMany(doctorsWithUserId);
  console.log(`\n  ✅ Inserted ${insertedDoctors.length} doctors:`);
  insertedDoctors.forEach((d) => {
    const linked = d.userId ? ' ← linked to doctor@demo.com' : '';
    console.log(`     • ${d.name} (${d.specialization}) ₹${d.consultationFee}${linked}`);
  });

  // ── 6. Seed appointments ──────────────────────────────────────────────────
  // 15 appointments across varied: patients, doctors, dates, slots,
  // visit types, and all 5 statuses.
  console.log('\n[Appointments]');

  const [drPriya, drRahul, drAnita, drSuresh, drMeena, drVikram] = insertedDoctors;
  const [pat0, pat1, pat2, pat3, pat4, pat5] = allPatients;

  const APPOINTMENTS_DATA = [
    // ── Status: booked ──────────────────────────────────────────────────
    {
      patient: pat0, doctor: drPriya,
      dateOffset: 3, timeSlot: '09:00', visitType: 'in-person', status: 'booked',
    },
    {
      patient: pat1, doctor: drRahul,
      dateOffset: 4, timeSlot: '10:00', visitType: 'video', status: 'booked',
    },
    {
      patient: pat2, doctor: drMeena,
      dateOffset: 5, timeSlot: '11:00', visitType: 'in-person', status: 'booked',
    },

    // ── Status: checked-in ───────────────────────────────────────────────
    {
      patient: pat3, doctor: drAnita,
      dateOffset: 0, timeSlot: '09:00', visitType: 'in-person', status: 'checked-in',
    },
    {
      patient: pat4, doctor: drVikram,
      dateOffset: 0, timeSlot: '09:30', visitType: 'video', status: 'checked-in',
    },

    // ── Status: in-consultation ──────────────────────────────────────────
    {
      patient: pat5, doctor: drPriya,
      dateOffset: 0, timeSlot: '10:00', visitType: 'in-person', status: 'in-consultation',
    },
    {
      patient: pat1, doctor: drMeena,
      dateOffset: 0, timeSlot: '10:30', visitType: 'video', status: 'in-consultation',
    },

    // ── Status: completed ────────────────────────────────────────────────
    {
      patient: pat0, doctor: drRahul,
      dateOffset: -7, timeSlot: '09:00', visitType: 'in-person', status: 'completed',
    },
    {
      patient: pat2, doctor: drAnita,
      dateOffset: -5, timeSlot: '11:00', visitType: 'video', status: 'completed',
    },
    {
      patient: pat3, doctor: drVikram,
      dateOffset: -3, timeSlot: '09:30', visitType: 'in-person', status: 'completed',
    },
    {
      patient: pat4, doctor: drPriya,
      dateOffset: -2, timeSlot: '12:00', visitType: 'video', status: 'completed',
    },
    {
      patient: pat5, doctor: drMeena,
      dateOffset: -1, timeSlot: '10:00', visitType: 'in-person', status: 'completed',
    },

    // ── Status: cancelled ────────────────────────────────────────────────
    {
      patient: pat1, doctor: drAnita,
      dateOffset: -4, timeSlot: '11:30', visitType: 'in-person', status: 'cancelled',
    },
    {
      patient: pat2, doctor: drRahul,
      dateOffset: 2, timeSlot: '12:30', visitType: 'video', status: 'cancelled',
    },
    {
      patient: pat0, doctor: drVikram,
      dateOffset: 1, timeSlot: '09:00', visitType: 'in-person', status: 'cancelled',
    },
  ];

  const appointmentDocs = APPOINTMENTS_DATA.map(({ patient, doctor, dateOffset: offset, timeSlot, visitType, status }) => ({
    appointmentNo: generateAppointmentNo(),
    patientId:     patient._id,
    doctorId:      doctor._id,
    date:          dateOffset(offset),
    timeSlot,
    visitType,
    fee:           computeFee(doctor.consultationFee, visitType),
    status,
  }));

  const inserted = await Appointment.insertMany(appointmentDocs);
  console.log(`  ✅ Inserted ${inserted.length} appointments:`);

  const statusCounts = inserted.reduce((acc, a) => {
    acc[a.status] = (acc[a.status] || 0) + 1;
    return acc;
  }, {});
  Object.entries(statusCounts).forEach(([s, n]) => console.log(`     • ${s}: ${n}`));

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('\n──────────────────────────────────────────────────────');
  console.log('Demo credentials:');
  console.log('  Patient : patient@demo.com / pass123  (has appointments)');
  console.log('  Doctor  : doctor@demo.com  / pass123  (Dr. Priya Sharma)');
  console.log('  Admin   : admin@demo.com   / pass123');
  console.log('Extra patients (all pass123):');
  EXTRA_PATIENTS.forEach((p) => console.log(`  ${p.email}`));
  console.log('──────────────────────────────────────────────────────\n');

  await mongoose.disconnect();
  console.log('Seeding complete.');
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
