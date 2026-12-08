// seed.js – creates sample doctors, demo accounts (patient, doctor, admin).
// Run once: node seed.js
// Safe to re-run: clears existing doctors before inserting.

require('dotenv').config();
const mongoose = require('mongoose');
const Doctor   = require('./models/Doctor');
const User     = require('./models/User');

const DOCTORS = [
  { name: 'Dr. Priya Sharma',  specialization: 'Cardiology',   consultationFee: 500, isAvailable: true  },
  { name: 'Dr. Rahul Mehta',   specialization: 'Dermatology',  consultationFee: 400, isAvailable: true  },
  { name: 'Dr. Anita Patel',   specialization: 'Neurology',    consultationFee: 800, isAvailable: true  },
  { name: 'Dr. Suresh Kumar',  specialization: 'Orthopedics',  consultationFee: 600, isAvailable: false },
];

async function upsertUser({ email, name, phone, password, role }) {
  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({ name, email, password, phone, role });
    console.log(`  ✅ Created ${role} account: ${email} / ${password}`);
  } else {
    // Re-set password so it is always known after re-seed
    user.password = password;
    await user.save();
    console.log(`  ✔  Updated ${role} account: ${email}`);
  }
  return user;
}

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB\n');

  // ── 1. Clear and re-insert doctor profiles ──────────────────────────────
  await Doctor.deleteMany({});
  console.log('Cleared doctors collection.');

  // ── 2. Demo patient ──────────────────────────────────────────────────────
  console.log('\n[Patient]');
  await upsertUser({
    name:     'Demo Patient',
    email:    'patient@demo.com',
    password: 'pass123',
    phone:    '9876543211',
    role:     'patient',
  });

  // ── 3. Demo admin ────────────────────────────────────────────────────────
  console.log('\n[Admin]');
  await upsertUser({
    name:     'Admin User',
    email:    'admin@demo.com',
    password: 'pass123',
    phone:    '9000000000',
    role:     'admin',
  });

  // ── 4. Demo doctor user + Doctor profile ─────────────────────────────────
  // The login route looks up Doctor by userId to embed doctorProfileId in the JWT.
  // We must create (or reuse) the User first, then create the linked Doctor profile.
  console.log('\n[Doctor]');
  const demoDoctor = await upsertUser({
    name:     'Dr. Demo',
    email:    'doctor@demo.com',
    password: 'pass123',
    phone:    '9876543210',
    role:     'doctor',
  });

  // Insert all sample doctors; the demo doctor user is linked to the first one
  // so the Doctor Dashboard works for the demo login immediately after seeding.
  const doctorsWithUserId = DOCTORS.map((d, i) => ({
    ...d,
    // Link the first seeded doctor profile to the demo doctor user account.
    // The rest have no userId (they are display-only records without login accounts).
    userId: i === 0 ? demoDoctor._id : null,
  }));

  const inserted = await Doctor.insertMany(doctorsWithUserId);
  console.log(`\n  ✅ Inserted ${inserted.length} doctors:`);
  inserted.forEach((d) => {
    const linked = d.userId ? ` ← linked to doctor@demo.com` : '';
    console.log(`     • ${d.name} (${d.specialization}) ₹${d.consultationFee}${linked}`);
  });

  console.log('\n──────────────────────────────────────────');
  console.log('Demo credentials:');
  console.log('  Patient : patient@demo.com / pass123');
  console.log('  Doctor  : doctor@demo.com  / pass123');
  console.log('  Admin   : admin@demo.com   / pass123');
  console.log('──────────────────────────────────────────\n');

  await mongoose.disconnect();
  console.log('Seeding complete.');
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
