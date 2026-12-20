function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function notFoundHandler(req, res) {
  res.status(404).json({ success: false, message: 'Route not found' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ success: false, message: 'Ukuran foto maksimal 8 MB.' });
  if (err instanceof require('multer').MulterError) return res.status(400).json({ success: false, message: 'Unggahan foto tidak valid.' });
  if (err.message?.startsWith('Format foto harus')) return res.status(400).json({ success: false, message: err.message });
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request body terlalu besar.' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'JSON tidak valid.' });
  }
  if (err.code === 'P2025') {
    return res.status(404).json({ success: false, message: 'Record not found' });
  }
  if (err.code === 'P2002') {
    return res.status(409).json({ success: false, message: 'Duplicate value on unique field' });
  }

  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    success: false,
    message: status >= 500 ? 'Internal server error' : (err.message || 'Request failed'),
  });
}

module.exports = { asyncHandler, notFoundHandler, errorHandler };
