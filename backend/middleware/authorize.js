// authorize – role-based access control middleware factory.
// Usage: authorize('doctor')  or  authorize('admin', 'doctor')
//
// It must be used AFTER authGuard, because it reads req.user.role
// which authGuard attaches to the request.

function authorize(...roles) {
  // Returns a middleware function that checks the user's role
  return function (req, res, next) {
    // If the logged-in user's role is not in the allowed list → 403 Forbidden
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(' or ')}.`,
      });
    }
    // Role is allowed – pass to the next middleware or route handler
    next();
  };
}

module.exports = authorize;
