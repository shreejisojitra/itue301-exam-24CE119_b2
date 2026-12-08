// seed.js – creates sample doctors and a demo doctor user account.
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
  { name: 'Dr. Suresh Kumar',  specialization: 'Orthopedics',  consultationFee: 600, isAvailable: false }, // one unavailable
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  // Clear existing doctors
  await Doctor.deleteMany({});
  const doctors = await Doctor.insertMany(DOCTORS);
  console.log(`Inserted ${doctors.length} doctors`);

  // Create a demo doctor login account (role: 'doctor').
  // The register endpoint forces role='patient', so we create doctors directly here.
  const existing = await User.findOne({ email: 'doctor@demo.com' });
  if (!existing) {
    await User.create({
      name:     'Dr. Demo',
      email:    'doctor@demo.com',
      password: 'pass123',   // pre-save hook in User model hashes this automatically
      phone:    '9876543210',
      role:     'doctor',
    });
    console.log('Created doctor demo account: doctor@demo.com / pass123');
  } else {
    // Re-set password in case it was double-hashed previously
    existing.password = 'pass123';
    await existing.save();
    console.log('Updated doctor demo account password');
  }

  // Create a demo patient account
  const existingPatient = await User.findOne({ email: 'patient@demo.com' });
  if (!existingPatient) {
    await User.create({
      name:     'Demo Patient',
      email:    'patient@demo.com',
      password: 'pass123',   // pre-save hook hashes this
      phone:    '9876543211',
      role:     'patient',
    });
    console.log('Created patient demo account: patient@demo.com / pass123');
  } else {
    existingPatient.password = 'pass123';
    await existingPatient.save();
    console.log('Updated patient demo account password');
  }

  await mongoose.disconnect();
  console.log('Seeding complete.');
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
