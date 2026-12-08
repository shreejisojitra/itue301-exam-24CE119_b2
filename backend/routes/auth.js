const express = require('express');
const jwt     = require('jsonwebtoken');
const User    = require('../models/User');

const router = express.Router();

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/auth/register
// Public – registers a new patient account.
// Role is ALWAYS 'patient' regardless of what the client sends.
// ─────────────────────────────────────────────────────────────────────────────
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    // Basic presence check before hitting the database
    if (!name || !email || !password || !phone) {
      return res.status(400).json({
        success: false,
        message: 'name, email, password and phone are all required.',
      });
    }

    // Create the user – role is hardcoded to 'patient' (exam requirement).
    // The password is hashed automatically by the User pre-save hook.
    const user = await User.create({ name, email, password, phone, role: 'patient' });

    // Never return the password hash – select only safe fields
    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      user: { _id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    // Pass to global error handler (handles duplicate email → 409, etc.)
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/auth/login
// Public – verifies credentials and returns a signed JWT.
// JWT payload contains { id, role } and expires in 1 hour.
// ─────────────────────────────────────────────────────────────────────────────
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    // Find the user AND include the password field (normally excluded by select:false)
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      // Use a generic message to avoid revealing whether the email exists
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Compare the plain-text password with the stored hash
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Sign a JWT containing the user id and role
    // The frontend stores this token and sends it in the Authorization header
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }  // token expires after 1 hour (exam requirement)
    );

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      // Return user info so the frontend can store name and role in AuthContext
      user: { _id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
