/**
 * Require the caller's activeRole to match one of the provided roles.
 * Must be used AFTER authenticate().
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!roles.includes(req.user.activeRole)) {
      return res.status(403).json({
        error: `Akses ditolak. Fitur ini membutuhkan role: ${roles.join(' atau ')}.`,
      });
    }
    next();
  };
}

module.exports = { requireRole };
