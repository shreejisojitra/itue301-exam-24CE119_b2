const mongoose = require('mongoose');

// All 8 time slots allowed by the exam specification
const ALLOWED_SLOTS = [
  '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30',
];

// validateAppointment – validates the POST /appointments request body
// BEFORE any database call is made (exam requirement).
// Returns 400 immediately if any field is invalid.

function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body;

  // 1. doctorId must be a valid MongoDB ObjectId
  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid or missing doctorId.',
    });
  }

  // 2. date must be present and a valid calendar date
  if (!date) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date is required.',
    });
  }

  const appointmentDate = new Date(date);

  if (isNaN(appointmentDate.getTime())) {
    return res.status(400).json({
      success: false,
      message: 'Invalid date format.',
    });
  }

  // date must NOT be in the past (compare at midnight UTC)
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  if (appointmentDate < today) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past.',
    });
  }

  // 3. timeSlot must be one of the 8 allowed values
  if (!timeSlot || !ALLOWED_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `Invalid time slot. Allowed: ${ALLOWED_SLOTS.join(', ')}`,
    });
  }

  // 4. visitType must be 'in-person' or 'video'
  if (visitType && !['in-person', 'video'].includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: "visitType must be 'in-person' or 'video'.",
    });
  }

  // All checks passed – hand off to the route controller
  next();
}

module.exports = validateAppointment;
