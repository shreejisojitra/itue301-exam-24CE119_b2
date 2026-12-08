const mongoose = require('mongoose');
const bcrypt   = require('bcrypt');

// User schema – stores patients, doctors, and admins.
// password has select:false so it is NEVER returned in a query unless
// we explicitly add .select('+password'). This prevents accidental leaks.
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,          // creates a unique index → duplicate gives code 11000
      lowercase: true,       // always store emails in lowercase
      trim: true,
      match: [/\S+@\S+\.\S+/, 'Please enter a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      select: false,         // never returned by default in query results
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      match: [/^\d{10}$/, 'Phone number must be exactly 10 digits'],
    },
    role: {
      type: String,
      enum: ['patient', 'doctor', 'admin'],
      default: 'patient',
    },
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

// Pre-save hook: hash the password before saving to MongoDB.
// This runs automatically whenever a User document is saved.
userSchema.pre('save', async function (next) {
  // Only hash if password was modified (avoid re-hashing on other updates)
  if (!this.isModified('password')) return next();
  // saltRounds = 10 is the standard secure value
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Instance method: compare a plain-text password against the stored hash.
// Called during login to verify credentials.
userSchema.methods.comparePassword = async function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
