const express             = require('express');
const mongoose            = require('mongoose');
const Appointment         = require('../models/Appointment');
const Doctor              = require('../models/Doctor');
const authGuard           = require('../middleware/authGuard');
const authorize           = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents   = require('../events/appointmentEvents');

const router = express.Router();

// Status transition order – used to enforce forward-only moves
const STATUS_ORDER = ['booked', 'checked-in', 'in-consultation', 'completed'];

// Helper: generate a unique appointment number.
// Format: MS + 13-digit timestamp + 3 random digits  e.g. MS17009876543210123
function generateAppointmentNo() {
  const random = Math.floor(Math.random() * 900 + 100); // 3-digit random number
  return `MS${Date.now()}${random}`;
}

// Helper: compute fee from doctor and visitType (exam spec rule)
//   in-person → consultationFee
//   video     → 80% of consultationFee, rounded to nearest rupee
function computeFee(consultationFee, visitType) {
  if (visitType === 'video') return Math.round(consultationFee * 0.8);
  return consultationFee;
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/appointments
// Patient only – book a new appointment.
// validateAppointment runs BEFORE any database query.
// ─────────────────────────────────────────────────────────────────────────────
router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,       // validates ObjectId, date, timeSlot, visitType
  async (req, res, next) => {
    try {
      const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body;

      // Store date at midnight UTC so two bookings for the same day compare equal
      const appointmentDate = new Date(date);
      appointmentDate.setUTCHours(0, 0, 0, 0);

      // (a) Check doctor exists and is available
      const doctor = await Doctor.findById(doctorId);
      if (!doctor) {
        return res.status(400).json({ success: false, message: 'Doctor not found.' });
      }
      if (!doctor.isAvailable) {
        return res.status(400).json({
          success: false,
          message: 'This doctor is currently not available.',
        });
      }

      // (b) Clash check: same doctor + same date + same time slot + not cancelled
      const clash = await Appointment.findOne({
        doctorId,
        date: appointmentDate,
        timeSlot,
        status: { $ne: 'cancelled' }, // cancelled slots can be rebooked
      });

      if (clash) {
        return res.status(409).json({
          success: false,
          message: 'This time slot is already booked for the selected doctor and date.',
        });
      }

      // (c) Compute fee server-side – ignore any fee the client may have sent
      const fee = computeFee(doctor.consultationFee, visitType);

      // (d) Generate unique appointment number
      const appointmentNo = generateAppointmentNo();

      // (e) Save and return 201
      const appointment = await Appointment.create({
        appointmentNo,
        patientId: req.user.id,
        doctorId,
        date: appointmentDate,
        timeSlot,
        visitType,
        fee,
        status: 'booked',
      });

      // ── Task 5: emit event for async background work ──────────────────
      // We emit AFTER the document is saved but BEFORE sending the response.
      // The listener (reminderListener.js) handles this asynchronously –
      // it does NOT block the response below.
      // Evidence: the requestLogger line for this POST appears in the console
      // BEFORE [REMINDER] done (which arrives 2 seconds later).
      appointmentEvents.emit('appointment-booked', {
        appointmentNo,
        doctorName: doctor.name,
        date:       appointmentDate.toISOString().split('T')[0],
        timeSlot,
      });

      // Send 201 immediately – the reminder runs in the background
      res.status(201).json({
        success: true,
        message: 'Appointment booked successfully.',
        appointment,
      });
    } catch (err) {
      next(err);
    }
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/appointments/my
// Patient only – list the logged-in patient's appointments.
// Sorted by date newest first; doctorId populated with name + specialization.
// ─────────────────────────────────────────────────────────────────────────────
router.get(
  '/my',
  authGuard,
  authorize('patient'),
  async (req, res, next) => {
    try {
      const appointments = await Appointment.find({ patientId: req.user.id })
        .populate('doctorId', 'name specialization') // only return these two fields
        .sort({ date: -1 });                         // newest first

      res.status(200).json({ success: true, appointments });
    } catch (err) {
      next(err);
    }
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/appointments/doctor
// Doctor only – returns all appointments assigned to the logged-in doctor.
// Uses req.user.doctorProfileId (embedded in JWT) to look up the Doctor doc,
// or falls back to finding the Doctor record by userId.
// Sorted by date ascending so the queue is in chronological order.
// ─────────────────────────────────────────────────────────────────────────────
router.get(
  '/doctor',
  authGuard,
  authorize('doctor'),
  async (req, res, next) => {
    try {
      // Resolve the Doctor document _id for this logged-in user
      let doctorDocId = req.user.doctorProfileId || null;

      if (!doctorDocId) {
        // Fallback: look up by userId (covers seeded demo doctor account)
        const Doctor = require('../models/Doctor');
        const doc = await Doctor.findOne({ userId: req.user.id }).select('_id');
        if (doc) doctorDocId = doc._id;
      }

      if (!doctorDocId) {
        return res.status(404).json({
          success: false,
          message: 'No doctor profile found for this account.',
        });
      }

      const appointments = await Appointment.find({ doctorId: doctorDocId })
        .populate('patientId', 'name phone email')
        .sort({ date: 1, timeSlot: 1 }); // chronological queue order

      res.status(200).json({ success: true, appointments });
    } catch (err) {
      next(err);
    }
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/v1/appointments/:id/cancel
// Owner only – cancel an appointment.
// Only allowed when status is 'booked'; cancelled slots become available again.
// ─────────────────────────────────────────────────────────────────────────────
router.patch(
  '/:id/cancel',
  authGuard,
  async (req, res, next) => {
    try {
      const { id } = req.params;

      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ success: false, message: 'Invalid appointment ID.' });
      }

      const appointment = await Appointment.findById(id);

      if (!appointment) {
        return res.status(404).json({ success: false, message: 'Appointment not found.' });
      }

      // 403 if the logged-in user is not the owner of this appointment
      if (appointment.patientId.toString() !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'You can only cancel your own appointments.',
        });
      }

      // Can only cancel a 'booked' appointment (exam requirement)
      if (appointment.status !== 'booked') {
        return res.status(400).json({
          success: false,
          message: `Cannot cancel an appointment with status '${appointment.status}'.`,
        });
      }

      appointment.status = 'cancelled';
      await appointment.save();

      // Populate doctorId so the frontend AppointmentCard has the doctor name
      await appointment.populate('doctorId', 'name specialization');

      res.status(200).json({
        success: true,
        message: 'Appointment cancelled successfully.',
        appointment,
      });
    } catch (err) {
      next(err);
    }
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/v1/appointments/:id/status
// Doctor only – advance status forward in the pipeline.
// Order: booked → checked-in → in-consultation → completed
// Any backward or skipped move returns 400.
// ─────────────────────────────────────────────────────────────────────────────
router.patch(
  '/:id/status',
  authGuard,
  authorize('doctor'),
  async (req, res, next) => {
    try {
      const { id } = req.params;

      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ success: false, message: 'Invalid appointment ID.' });
      }

      const appointment = await Appointment.findById(id);

      if (!appointment) {
        return res.status(404).json({ success: false, message: 'Appointment not found.' });
      }

      const currentIndex = STATUS_ORDER.indexOf(appointment.status);

      // Status is not in the forward-movable list (e.g. already 'cancelled')
      if (currentIndex === -1) {
        return res.status(400).json({
          success: false,
          message: `Cannot advance status from '${appointment.status}'.`,
        });
      }

      // Already at the last status
      if (currentIndex === STATUS_ORDER.length - 1) {
        return res.status(400).json({
          success: false,
          message: 'Appointment is already completed.',
        });
      }

      // Move exactly one step forward
      appointment.status = STATUS_ORDER[currentIndex + 1];
      await appointment.save();

      res.status(200).json({
        success: true,
        message: `Status updated to '${appointment.status}'.`,
        appointment,
      });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
