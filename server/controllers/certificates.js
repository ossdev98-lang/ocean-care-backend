import { query } from '../config/db.js';

export async function listCertificates(req, res) {
  try {
    const { display_status } = req.query;
    let sql = 'SELECT * FROM certificates WHERE 1=1';
    const params = [];

    if (display_status !== undefined) {
      sql += ' AND display_status = $1';
      params.push(display_status === 'true');
    }

    sql += ' ORDER BY name ASC';

    const result = await query(sql, params);
    res.json({ certificates: result.rows });
  } catch (error) {
    console.error('List certificates error:', error);
    res.status(500).json({ error: 'Failed to load certificates', code: 'LIST_CERTIFICATES_ERROR' });
  }
}

export async function getCertificate(req, res) {
  try {
    const { id } = req.params;
    const result = await query('SELECT * FROM certificates WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Certificate not found', code: 'CERTIFICATE_NOT_FOUND' });
    }

    res.json({ certificate: result.rows[0] });
  } catch (error) {
    console.error('Get certificate error:', error);
    res.status(500).json({ error: 'Failed to load certificate', code: 'GET_CERTIFICATE_ERROR' });
  }
}

export async function createCertificate(req, res) {
  try {
    const {
      name, subtitle, issuing_organization, certificate_number,
      registration_date, first_surveillance_date, second_surveillance_date,
      expiry_date, scope, scope_label, display_status, verification_notes, verified,
      certificate_pdf, preview_image,
    } = req.body;

    const existing = await query('SELECT id FROM certificates WHERE certificate_number = $1', [certificate_number]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Certificate number already exists', code: 'DUPLICATE_CERTIFICATE' });
    }

    const result = await query(
      `INSERT INTO certificates (
        name, subtitle, issuing_organization, certificate_number,
        registration_date, first_surveillance_date, second_surveillance_date,
        expiry_date, scope, scope_label, display_status, verification_notes,
        verified, certificate_pdf, preview_image
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      RETURNING *`,
      [
        name, subtitle || null, issuing_organization, certificate_number,
        registration_date || null, first_surveillance_date || null, second_surveillance_date || null,
        expiry_date || null, scope || null, scope_label || null,
        display_status !== false, verification_notes || null,
        verified === true, certificate_pdf || null, preview_image || null,
      ]
    );

    res.status(201).json({ certificate: result.rows[0] });
  } catch (error) {
    console.error('Create certificate error:', error);
    res.status(500).json({ error: 'Failed to create certificate', code: 'CREATE_CERTIFICATE_ERROR' });
  }
}

export async function updateCertificate(req, res) {
  try {
    const { id } = req.params;
    const {
      name, subtitle, issuing_organization, certificate_number,
      registration_date, first_surveillance_date, second_surveillance_date,
      expiry_date, scope, scope_label, display_status, verification_notes, verified,
      certificate_pdf, preview_image,
    } = req.body;

    const existing = await query('SELECT id FROM certificates WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Certificate not found', code: 'CERTIFICATE_NOT_FOUND' });
    }

    if (certificate_number) {
      const numCheck = await query('SELECT id FROM certificates WHERE certificate_number = $1 AND id != $2', [certificate_number, id]);
      if (numCheck.rows.length > 0) {
        return res.status(409).json({ error: 'Certificate number already exists', code: 'DUPLICATE_CERTIFICATE' });
      }
    }

    const result = await query(
      `UPDATE certificates
       SET name = COALESCE($1, name),
           subtitle = COALESCE($2, subtitle),
           issuing_organization = COALESCE($3, issuing_organization),
           certificate_number = COALESCE($4, certificate_number),
           registration_date = COALESCE($5, registration_date),
           first_surveillance_date = COALESCE($6, first_surveillance_date),
           second_surveillance_date = COALESCE($7, second_surveillance_date),
           expiry_date = COALESCE($8, expiry_date),
           scope = COALESCE($9, scope),
           scope_label = COALESCE($10, scope_label),
           display_status = COALESCE($11, display_status),
           verification_notes = COALESCE($12, verification_notes),
           verified = COALESCE($13, verified),
           certificate_pdf = COALESCE($14, certificate_pdf),
           preview_image = COALESCE($15, preview_image),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $16
       RETURNING *`,
      [
        name, subtitle, issuing_organization, certificate_number,
        registration_date, first_surveillance_date, second_surveillance_date,
        expiry_date, scope, scope_label, display_status,
        verification_notes, verified, certificate_pdf, preview_image,
        id,
      ]
    );

    res.json({ certificate: result.rows[0] });
  } catch (error) {
    console.error('Update certificate error:', error);
    res.status(500).json({ error: 'Failed to update certificate', code: 'UPDATE_CERTIFICATE_ERROR' });
  }
}

export async function deleteCertificate(req, res) {
  try {
    const { id } = req.params;

    const existing = await query('SELECT id FROM certificates WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Certificate not found', code: 'CERTIFICATE_NOT_FOUND' });
    }

    await query('DELETE FROM certificates WHERE id = $1', [id]);
    res.json({ message: 'Certificate deleted successfully' });
  } catch (error) {
    console.error('Delete certificate error:', error);
    res.status(500).json({ error: 'Failed to delete certificate', code: 'DELETE_CERTIFICATE_ERROR' });
  }
}

export async function uploadCertificateDocument(req, res) {
  try {
    const { id } = req.params;
    if (!req.file) {
      return res.status(400).json({ error: 'No certificate PDF provided', code: 'NO_FILE' });
    }

    const documentUrl = `/uploads/certificates/${req.file.filename}`;
    const result = await query(
      'UPDATE certificates SET certificate_pdf = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [documentUrl, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Certificate not found', code: 'CERTIFICATE_NOT_FOUND' });
    }

    res.json({ certificate: result.rows[0] });
  } catch (error) {
    console.error('Upload certificate document error:', error);
    res.status(500).json({ error: 'Failed to upload certificate document', code: 'UPLOAD_CERTIFICATE_ERROR' });
  }
}

export default { listCertificates, getCertificate, createCertificate, updateCertificate, deleteCertificate, uploadCertificateDocument };
