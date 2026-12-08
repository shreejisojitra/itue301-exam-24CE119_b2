// Load environment variables from .env FIRST – before any other require
require('dotenv').config();

const express    = require('express');
const cors       = require('cors');
const mongoose   = require('mongoose');

// Route files
const authRoutes        = require('./routes/auth');
const doctorRoutes      = require('./routes/doctors');
const appointmentRoutes = require('./routes/appointments');
const adminRoutes       = require('./routes/admin');

// Middleware files
const requestLogger = require('./middleware/requestLogger');
const { notFound, globalErrorHandler } = require('./middleware/errorHandler');

// ── Task 5: Register reminder listener ONCE at server start ──────────────────
// Importing this file is enough – it registers the 'appointment-booked'
// listener on the shared appointmentEvents emitter as a side-effect.
require('./listeners/reminderListener');

// ── App setup ─────────────────────────────────────────────────────────────────
const app  = express();
const PORT = process.env.PORT || 5000;

// ── Global middleware ─────────────────────────────────────────────────────────

// Allow requests from the React frontend (Vite dev server on port 5173)
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:3000'],
  credentials: true,
}));

// Parse incoming JSON request bodies
app.use(express.json());

// Log every request: [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
app.use(requestLogger);

// ── API Routes ────────────────────────────────────────────────────────────────
app.use('/api/v1/auth',         authRoutes);
app.use('/api/v1/doctors',      doctorRoutes);
app.use('/api/v1/appointments', appointmentRoutes);
app.use('/api/v1/admin',        adminRoutes);

// Health-check – quick way to confirm the server is running
app.get('/api/v1/health', (req, res) => {
  res.json({ success: true, message: 'MediSlot API is running.' });
});

// ── Error handlers (must be LAST) ─────────────────────────────────────────────
app.use(notFound);             // 404 for unknown routes
app.use(globalErrorHandler);   // handles all errors passed via next(err)

// ── MongoDB connection → then start server ────────────────────────────────────
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB');
    app.listen(PORT, () => {
      console.log(`🚀 MediSlot backend running on http://localhost:${PORT}`);
      console.log(`   Endpoints available at http://localhost:${PORT}/api/v1/`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1); // exit with failure code so the error is visible
  });
