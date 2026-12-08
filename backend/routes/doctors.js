const express   = require('express');
const mongoose  = require('mongoose');
const Doctor    = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/doctors
// Public – returns all doctors with their fees.
// Task 5 will add node-cache here; for now it always queries MongoDB.
// ─────────────────────────────────────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const doctors = await Doctor.find();
    res.status(200).json({ success: true, doctors });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/v1/doctors/:id
// Doctor only – toggles the isAvailable field.
// Task 5 will add cache invalidation here.
// ─────────────────────────────────────────────────────────────────────────────
router.patch(
  '/:id',
  authGuard,                // must be logged in
  authorize('doctor'),      // must have role 'doctor'
  async (req, res, next) => {
    try {
      const { id } = req.params;

      // Validate the id format before hitting the database (exam hint)
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ success: false, message: 'Invalid doctor ID.' });
      }

      const doctor = await Doctor.findById(id);

      if (!doctor) {
        return res.status(404).json({ success: false, message: 'Doctor not found.' });
      }

      // Toggle: if currently available → make unavailable, and vice versa
      doctor.isAvailable = !doctor.isAvailable;
      await doctor.save();

      res.status(200).json({
        success: true,
        message: `Doctor availability updated to ${doctor.isAvailable}.`,
        doctor,
      });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
