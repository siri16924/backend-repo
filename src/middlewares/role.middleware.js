/**
 * Middleware to check if user has required role(s)
 * @param {string|string[]} allowedRoles - Single role or array of allowed roles
 */
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }
    
    const userRole = req.user.role;
    
    // Flatten the allowedRoles array (handles both spread and array arguments)
    const roles = allowedRoles.flat();
    
    if (!roles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(" or ")}`,
      });
    }
    
    next();
  };
};

/**
 * Middleware to check if user is a participant
 */
const requireParticipant = requireRole("PARTICIPANT");

/**
 * Middleware to check if user is an organizer
 */
const requireOrganizer = requireRole("ORGANIZER");

/**
 * Middleware to check if user is an admin
 */
const requireAdmin = requireRole("ADMIN");

/**
 * Middleware to check if user is either organizer or admin
 */
const requireOrganizerOrAdmin = requireRole("ORGANIZER", "ADMIN");

module.exports = {
  requireRole,
  requireParticipant,
  requireOrganizer,
  requireAdmin,
  requireOrganizerOrAdmin,
};
