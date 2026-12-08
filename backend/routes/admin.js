const express  = require('express');
const mongoose = require('mongoose');
const User       = require('../models/User');
const Doctor     = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const authGuard  = require('../middleware/authGuard');
const authorize  = require('../middleware/authorize');

const router = express.Router();

// All admin routes require a valid JWT AND the 'admin' role.
// authGuard → authorize('admin') is applied to every route below.
router.use(authGuard, authorize('admin'));

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/admin/stats
// Returns clinic-wide counts: total patients, doctors, appointments.
// ─────────────────────────────────────────────────────────────────────────────
router.get('/stats', async (req, res, next) => {
  try {
    const [totalPatients, totalDoctors, totalAppointments,
           bookedCount, completedCount, cancelledCount] = await Promise.all([
      User.countDocuments({ role: 'patient' }),
      Doctor.countDocuments(),
      Appointment.countDocuments(),
      Appointment.countDocuments({ status: 'booked' }),
      Appointment.countDocuments({ status: 'completed' }),
      Appointment.countDocuments({ status: 'cancelled' }),
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalPatients,
        totalDoctors,
        totalAppointments,
        bookedCount,
        completedCount,
        cancelledCount,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/admin/doctors
// Returns all doctor profiles with their User account info populated.
// ─────────────────────────────────────────────────────────────────────────────
router.get('/doctors', async (req, res, next) => {
  try {
    const doctors = await Doctor.find()
      .populate('userId', 'name email phone')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, doctors });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/admin/doctors
// Admin creates a new doctor: creates User account + Doctor profile atomically.
// Body: { name, email, password, phone, specialization, consultationFee }
// ─────────────────────────────────────────────────────────────────────────────
router.post('/doctors', async (req, res, next) => {
  try {
    const { name, email, password, phone, specialization, consultationFee } = req.body;

    if (!name || !email || !password || !phone || !specialization || !consultationFee) {
      return res.status(400).json({
        success: false,
        message: 'name, email, password, phone, specialization and consultationFee are all required.',
      });
    }

    const fee = Number(consultationFee);
    if (isNaN(fee) || fee < 100 || fee > 5000) {
      return res.status(400).json({
        success: false,
        message: 'consultationFee must be between 100 and 5000.',
      });
    }

    // Create User account with role 'doctor'
    const user = await User.create({ name, email, password, phone, role: 'doctor' });

    // Create Doctor profile linked to that User
    const doctor = await Doctor.create({
      userId:          user._id,
      name:            name.trim(),
      specialization:  specialization.trim(),
      consultationFee: Math.round(fee),
      isAvailable:     true,
    });

    res.status(201).json({
      success: true,
      message: 'Doctor account created successfully.',
      doctor,
      user: { _id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/v1/admin/doctors/:id
// Admin edits a doctor profile (name, specialization, fee, availability).
// ─────────────────────────────────────────────────────────────────────────────
router.patch('/doctors/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid doctor ID.' });
    }

    const { name, specialization, consultationFee, isAvailable } = req.body;
    const updates = {};
    if (name            !== undefined) updates.name            = name.trim();
    if (specialization  !== undefined) updates.specialization  = specialization.trim();
    if (consultationFee !== undefined) {
      const fee = Number(consultationFee);
      if (isNaN(fee) || fee < 100 || fee > 5000) {
        return res.status(400).json({ success: false, message: 'consultationFee must be between 100 and 5000.' });
      }
      updates.consultationFee = Math.round(fee);
    }
    if (isAvailable !== undefined) updates.isAvailable = Boolean(isAvailable);

    const doctor = await Doctor.findByIdAndUpdate(id, updates, { new: true, runValidators: true });

    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found.' });
    }

    res.status(200).json({ success: true, message: 'Doctor updated.', doctor });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/v1/admin/doctors/:id
// Admin removes a doctor profile (and optionally their User account).
// ─────────────────────────────────────────────────────────────────────────────
router.delete('/doctors/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid doctor ID.' });
    }

    const doctor = await Doctor.findById(id);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found.' });
    }

    // Remove linked User account if present
    if (doctor.userId) {
      await User.findByIdAndDelete(doctor.userId);
    }

    await Doctor.findByIdAndDelete(id);

    res.status(200).json({ success: true, message: 'Doctor removed successfully.' });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/admin/patients
// Returns all registered patients.
// ─────────────────────────────────────────────────────────────────────────────
router.get('/patients', async (req, res, next) => {
  try {
    const patients = await User.find({ role: 'patient' })
      .select('-password')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, patients });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/admin/appointments
// Returns all appointments with patient and doctor info populated.
// ─────────────────────────────────────────────────────────────────────────────
router.get('/appointments', async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .populate('patientId', 'name email phone')
      .populate('doctorId',  'name specialization')
      .sort({ date: -1, timeSlot: -1 });
    res.status(200).json({ success: true, appointments });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
