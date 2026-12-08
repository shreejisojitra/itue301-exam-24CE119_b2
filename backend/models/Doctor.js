const mongoose = require('mongoose');

// Doctor schema – stores clinic doctors with their fee and availability.
// userId links this Doctor profile to its User account (for auth).
const doctorSchema = new mongoose.Schema(
  {
    // Link to the User account that owns this doctor profile.
    // Populated when a doctor registers via /api/v1/auth/register.
    // Null for doctors seeded directly (legacy).
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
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
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Doctor', doctorSchema);
