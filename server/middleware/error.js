export function errorHandler(err, req, res, next) {
  console.error('Error:', err);

  if (err.code === 'VALIDATION_ERROR') {
    return res.status(400).json(err);
  }

  if (err.code === 'UNAUTHORIZED' || err.code === 'INVALID_SESSION') {
    return res.status(401).json(err);
  }

  if (err.code === 'ACCOUNT_DEACTIVATED') {
    return res.status(403).json(err);
  }

  if (err.code === 'UPLOAD_ERROR' || err.code === 'FILE_TOO_LARGE' || err.code === 'TOO_MANY_FILES') {
    return res.status(400).json(err);
  }

  if (err.message && err.message.includes('duplicate key')) {
    return res.status(409).json({ error: 'Duplicate entry', code: 'DUPLICATE_ENTRY' });
  }

  if (err.message && err.message.includes('foreign key')) {
    return res.status(400).json({ error: 'Referenced record not found', code: 'INVALID_REFERENCE' });
  }

  res.status(500).json({ error: 'Internal server error', code: 'INTERNAL_ERROR' });
}

export function notFound(req, res) {
  res.status(404).json({ error: 'Not found', code: 'NOT_FOUND' });
}

export default { errorHandler, notFound };
