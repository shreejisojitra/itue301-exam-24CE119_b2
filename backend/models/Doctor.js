const mongoose = require('mongoose');

// Doctor schema – stores clinic doctors with their fee and availability.
// Doctors are created directly in MongoDB (not via the register endpoint).
const doctorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Doctor name is required'],
      trim: true,
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required'],
      trim: true,
    },
    consultationFee: {
      type: Number,
      required: [true, 'Consultation fee is required'],
      min: [100, 'Fee must be at least ₹100'],
      max: [5000, 'Fee cannot exceed ₹5000'],
    },
    isAvailable: {
      type: Boolean,
      default: true, // doctors are available by default
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Doctor', doctorSchema);
