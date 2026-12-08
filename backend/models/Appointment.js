const mongoose = require('mongoose');

// The 8 allowed time slots from the exam specification
const ALLOWED_SLOTS = [
  '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30',
];

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      required: [true, 'Appointment number is required'],
      unique: true, // guarantees no two appointments share the same number
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',           // reference to the User collection
      required: [true, 'Patient ID is required'],
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',         // reference to the Doctor collection
      required: [true, 'Doctor ID is required'],
    },
    date: {
      type: Date,
      required: [true, 'Appointment date is required'],
    },
    timeSlot: {
      type: String,
      enum: {
        values:  ALLOWED_SLOTS,
        message: 'Invalid time slot. Allowed: 09:00 09:30 10:00 10:30 11:00 11:30 12:00 12:30',
      },
      required: [true, 'Time slot is required'],
    },
    visitType: {
      type: String,
      enum: {
        values:  ['in-person', 'video'],
        message: "visitType must be 'in-person' or 'video'",
      },
      default: 'in-person',
    },
    fee: {
      type: Number,
      min: [0, 'Fee cannot be negative'],
    },
    status: {
      type: String,
      enum: {
        values:  ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'],
        message: "Invalid status value: {VALUE}",
      },
      default: 'booked',
    },
  },
  { timestamps: true }
);

// Compound index 1: prevents double-booking (same doctor + date + slot)
// Used by the clash-check query in the appointments controller
appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });

// Compound index 2: speeds up "my appointments" queries sorted by date desc
appointmentSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
