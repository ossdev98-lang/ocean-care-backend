import { query } from '../config/db.js';

export async function requireAdmin(req, res, next) {
  if (!req.session || !req.session.adminId) {
    return res.status(401).json({ error: 'Authentication required', code: 'UNAUTHORIZED' });
  }

  try {
    const result = await query(
      'SELECT id, email, full_name, role, is_active FROM admin_users WHERE id = $1',
      [req.session.adminId]
    );

    if (result.rows.length === 0) {
      req.session.destroy(() => {});
      return res.status(401).json({ error: 'Invalid session', code: 'INVALID_SESSION' });
    }

    if (!result.rows[0].is_active) {
      return res.status(403).json({ error: 'Account deactivated', code: 'ACCOUNT_DEACTIVATED' });
    }

    req.admin = result.rows[0];
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ error: 'Authentication error', code: 'AUTH_ERROR' });
  }
}

export async function optionalAdmin(req, res, next) {
  if (req.session && req.session.adminId) {
    try {
      const result = await query(
        'SELECT id, email, full_name, role, is_active FROM admin_users WHERE id = $1',
        [req.session.adminId]
      );
      if (result.rows.length > 0 && result.rows[0].is_active) {
        req.admin = result.rows[0];
      }
    } catch (error) {
      console.error('Optional auth error:', error);
    }
  }
  next();
}

export default { requireAdmin, optionalAdmin };
