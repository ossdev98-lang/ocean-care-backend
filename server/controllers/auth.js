import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import { config } from '../config/index.js';

export async function login(req, res) {
  try {
    const { email, password } = req.body;

    const result = await query(
      'SELECT id, email, password_hash, full_name, role, is_active FROM admin_users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials', code: 'INVALID_CREDENTIALS' });
    }

    const user = result.rows[0];

    if (!user.is_active) {
      return res.status(403).json({ error: 'Account deactivated', code: 'ACCOUNT_DEACTIVATED' });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials', code: 'INVALID_CREDENTIALS' });
    }

    req.session.adminId = user.id;
    req.session.adminEmail = user.email;
    req.session.adminRole = user.role;

    await query(
      'UPDATE admin_users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1',
      [user.id]
    );

    res.json({
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed', code: 'LOGIN_ERROR' });
  }
}

export async function logout(req, res) {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Logout failed', code: 'LOGOUT_ERROR' });
    }
    res.clearCookie(config.session.cookieName);
    res.json({ message: 'Logged out successfully' });
  });
}

export async function me(req, res) {
  if (!req.session || !req.session.adminId) {
    return res.status(401).json({ error: 'Not authenticated', code: 'NOT_AUTHENTICATED' });
  }

  try {
    const result = await query(
      'SELECT id, email, full_name, role, is_active, last_login_at FROM admin_users WHERE id = $1',
      [req.session.adminId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'User not found', code: 'USER_NOT_FOUND' });
    }

    res.json({ user: result.rows[0] });
  } catch (error) {
    console.error('Me error:', error);
    res.status(500).json({ error: 'Failed to get user', code: 'ME_ERROR' });
  }
}

export async function seedAdmin() {
  try {
    const existing = await query('SELECT id FROM admin_users WHERE email = $1', [config.admin.email]);
    if (existing.rows.length > 0) {
      console.log('Admin user already exists');
      return;
    }

    const passwordHash = await bcrypt.hash(config.admin.password, 10);
    await query(
      'INSERT INTO admin_users (email, password_hash, full_name, role) VALUES ($1, $2, $3, $4)',
      [config.admin.email, passwordHash, 'Administrator', 'admin']
    );
    console.log('Default admin user created:', config.admin.email);
  } catch (error) {
    console.error('Seed admin error:', error);
  }
}

export default { login, logout, me, seedAdmin };
