const express = require('express');
const jwt     = require('jsonwebtoken');
const User    = require('../models/User');
const Doctor  = require('../models/Doctor'); // used in login to find doctorProfileId

const router = express.Router();

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/auth/register
// Public – registers a new patient OR doctor account.
//
// For role='doctor', two extra fields are required:
//   specialization  – e.g. "Cardiology"
//   consultationFee – number between 100 and 5000
//
// When role='doctor':
//   1. User document is created with role='doctor'
//   2. Doctor document is created linked to that User via userId
//   3. The doctor immediately appears in GET /api/v1/doctors
// ─────────────────────────────────────────────────────────────────────────────
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    // Basic presence check
    if (!name || !email || !password || !phone) {
      return res.status(400).json({
        success: false,
        message: 'name, email, password and phone are all required.',
      });
    }

    // Registration ALWAYS creates a patient account.
    // Doctors and admins are created only via seed.js or admin panel.
    // This prevents privilege escalation through the public registration endpoint.
    const userRole = 'patient';

    // Create the User document (password hashed by pre-save hook)
    const user = await User.create({ name, email, password, phone, role: userRole });

    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      user: { _id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/auth/login
// Public – verifies credentials and returns a signed JWT.
// JWT payload: { id, role, doctorProfileId? }
// ─────────────────────────────────────────────────────────────────────────────
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    // For doctor users, also fetch their Doctor profile _id so the
    // frontend / backend can match appointments to the right Doctor document.
    let doctorProfileId = null;
    if (user.role === 'doctor') {
      const doctorDoc = await Doctor.findOne({ userId: user._id }).select('_id');
      if (doctorDoc) doctorProfileId = doctorDoc._id;
    }

    // JWT payload includes doctorProfileId (null for patients)
    const token = jwt.sign(
      { id: user._id, role: user.role, doctorProfileId },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        _id:             user._id,
        name:            user.name,
        email:           user.email,
        role:            user.role,
        doctorProfileId, // frontend stores this so DoctorPanel can filter by it
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
