const path = require('path');
const express = require('express');
const bookEntityService = require('./services/bookEntityService');
const reviewRoutes = require('./routes/reviewRoutes');

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Health check — berguna untuk memastikan server hidup sebelum uji Postman
app.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'Server Get The Book berjalan.' });
});

// Daftar buku untuk dropdown/pilihan di antarmuka frontend
app.get('/api/books', async (req, res, next) => {
  try {
    const books = await bookEntityService.list();
    res.status(200).json({
      success: true,
      message: 'Daftar buku berhasil dimuat.',
      data: books,
    });
  } catch (err) {
    next(err);
  }
});

app.use('/api/reviews', reviewRoutes);

// 404 untuk route yang tidak dikenal
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
});

// Error handler terpusat (exceptional flow: kegagalan database, dsb.)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.statusCode || 500;
  if (status === 500) {
    console.error('[ERROR]', err);
  }
  return res.status(status).json({
    success: false,
    message:
      status === 500
        ? 'Terjadi kesalahan pada server. Silakan muat ulang halaman.'
        : err.message,
    ...(err.details && err.details.length > 0 ? { errors: err.details } : {}),
  });
});

module.exports = app;
