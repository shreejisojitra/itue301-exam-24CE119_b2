const jwt = require('jsonwebtoken');

// authGuard – protects routes that require a logged-in user.
// It reads the Authorization header, verifies the JWT, and attaches
// req.user = { id, role } so downstream route handlers know who is calling.

function authGuard(req, res, next) {
  // The header format is: "Authorization: Bearer <token>"
  const authHeader = req.headers.authorization;

  // No header at all → token is missing
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. No token provided.',
    });
  }

  // Extract the token string after "Bearer "
  const token = authHeader.split(' ')[1];

  try {
    // jwt.verify throws an error if the token is invalid or expired
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach the decoded payload to the request object.
    // doctorProfileId is embedded in the JWT at login time (null for non-doctors).
    req.user = {
      id:             decoded.id,
      role:           decoded.role,
      doctorProfileId: decoded.doctorProfileId || null,
    };

    next(); // token is valid – proceed to the route handler
  } catch (err) {
    // Token is invalid, tampered with, or expired
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token. Please log in again.',
    });
  }
}

module.exports = authGuard;
