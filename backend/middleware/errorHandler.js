// errorHandler.js – contains both the 404 handler and the global error handler.
// Both must be registered LAST in server.js, after all routes.

// 404 handler – catches any request that did not match a route
function notFound(req, res, next) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

// Global error handler – Express calls this when any route/middleware
// calls next(err) with an error object.
// The 'err' parameter is what distinguishes this from a normal middleware.
function globalErrorHandler(err, req, res, next) {
  console.error('[ERROR]', err.message); // log internally but never expose stack

  // --- Map Mongoose errors to meaningful HTTP responses ---

  // ValidationError: schema-level required/enum/min/max failed
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: messages.join(', ') });
  }

  // Duplicate key error (e.g. email already registered, duplicate appointmentNo)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({
      success: false,
      message: `${field} already exists.`,
    });
  }

  // CastError: an invalid MongoDB ObjectId was passed (e.g. /doctors/abc)
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ID format for field: ${err.path}`,
    });
  }

  // JWT errors (should normally be caught in authGuard, but just in case)
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }

  // Fallback: 500 Internal Server Error – NO stack trace in response
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error.',
  });
}

module.exports = { notFound, globalErrorHandler };
