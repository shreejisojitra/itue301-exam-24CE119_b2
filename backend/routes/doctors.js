const express   = require('express');
const mongoose  = require('mongoose');
const NodeCache = require('node-cache');
const Doctor    = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

// ── In-memory cache (Task 5) ──────────────────────────────────────────────────
// TTL = 60 seconds: cached data expires automatically after 60 s.
// stdTTL is set here so every set() call uses it by default.
const cache = new NodeCache({ stdTTL: 60 });

// Single cache key for the doctors list – using one key makes invalidation
// a single cache.del() call (exam hint).
const CACHE_KEY = 'doctors:all';

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/doctors
// Public – returns all doctors with their fees.
// Served from cache (HIT) if available; otherwise queries MongoDB (MISS).
// X-Cache response header tells the client which path was taken.
// ─────────────────────────────────────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    // Try to read from cache first
    const cached = cache.get(CACHE_KEY);

    if (cached) {
      // Cache HIT – return the stored value without touching MongoDB
      res.set('X-Cache', 'HIT');
      return res.status(200).json({ success: true, doctors: cached });
    }

    // Cache MISS – fetch from MongoDB and store the result in cache
    const doctors = await Doctor.find();

    // Store in cache; it will auto-expire after 60 seconds
    cache.set(CACHE_KEY, doctors);

    res.set('X-Cache', 'MISS');
    res.status(200).json({ success: true, doctors });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/v1/doctors/:id
// Doctor only – toggles the isAvailable field.
// Invalidates the cache so the next GET is a MISS and shows updated data.
// ─────────────────────────────────────────────────────────────────────────────
router.patch(
  '/:id',
  authGuard,
  authorize('doctor'),
  async (req, res, next) => {
    try {
      const { id } = req.params;

      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ success: false, message: 'Invalid doctor ID.' });
      }

      const doctor = await Doctor.findById(id);

      if (!doctor) {
        return res.status(404).json({ success: false, message: 'Doctor not found.' });
      }

      // Toggle availability
      doctor.isAvailable = !doctor.isAvailable;
      await doctor.save();

      // ── Cache invalidation ──────────────────────────────────────────────
      // Delete the cached doctors list so the next GET fetches fresh data
      // from MongoDB and reflects the updated availability.
      cache.del(CACHE_KEY);
      console.log(`[CACHE] Invalidated key "${CACHE_KEY}" after doctor update`);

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
