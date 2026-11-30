import { query } from '../config/db.js';

export async function getSettings(req, res) {
  try {
    const { group_name } = req.query;
    let sql = 'SELECT * FROM site_settings WHERE 1=1';
    const params = [];

    if (group_name) {
      sql += ' AND group_name = $1';
      params.push(group_name);
    }

    sql += ' ORDER BY group_name ASC, setting_key ASC';

    const result = await query(sql, params);

    // Convert to key-value map
    const settings = {};
    result.rows.forEach((row) => {
      let value = row.setting_value;
      if (row.setting_type === 'json') {
        try {
          value = JSON.parse(value);
        } catch (e) {
          value = row.setting_value;
        }
      }
      settings[row.setting_key] = value;
    });

    res.json({ settings, records: result.rows });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: 'Failed to load settings', code: 'GET_SETTINGS_ERROR' });
  }
}

export async function upsertSetting(req, res) {
  try {
    const { setting_key, setting_value, setting_type, group_name, description } = req.body;

    const existing = await query('SELECT id FROM site_settings WHERE setting_key = $1', [setting_key]);

    let result;
    if (existing.rows.length > 0) {
      result = await query(
        `UPDATE site_settings
         SET setting_value = COALESCE($1, setting_value),
             setting_type = COALESCE($2, setting_type),
             group_name = COALESCE($3, group_name),
             description = COALESCE($4, description),
             updated_at = CURRENT_TIMESTAMP
         WHERE setting_key = $5
         RETURNING *`,
        [setting_value, setting_type, group_name, description, setting_key]
      );
    } else {
      result = await query(
        `INSERT INTO site_settings (setting_key, setting_value, setting_type, group_name, description)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [setting_key, setting_value || null, setting_type || 'text', group_name || 'general', description || null]
      );
    }

    res.json({ setting: result.rows[0] });
  } catch (error) {
    console.error('Upsert setting error:', error);
    res.status(500).json({ error: 'Failed to save setting', code: 'UPSERT_SETTING_ERROR' });
  }
}

export default { getSettings, upsertSetting };
