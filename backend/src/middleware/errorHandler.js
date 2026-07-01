function notFound(req, res) {
  res.status(404).json({ error: `Endpoint tidak ditemukan: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error('Unhandled error:', err);

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Format JSON tidak valid pada request body.' });
  }

  const status = err.status || 500;
  res.status(status).json({
    error: status === 500 ? 'Terjadi kesalahan internal pada server.' : err.message,
  });
}

module.exports = { notFound, errorHandler };
