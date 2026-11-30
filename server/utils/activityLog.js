import { query } from '../config/db.js';

export async function logActivity({ adminId, action, entityType, entityId, details, ipAddress, userAgent }) {
  try {
    await query(
      `INSERT INTO admin_activity_logs (admin_id, action, entity_type, entity_id, details, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        adminId || null,
        action,
        entityType || null,
        entityId || null,
        details ? JSON.stringify(details) : '{}',
        ipAddress || null,
        userAgent || null,
      ]
    );
  } catch (error) {
    console.error('Activity log error:', error);
  }
}

export default { logActivity };
