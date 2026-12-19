const pool = require('../config/db');

async function findById(id) {
  const [rows] = await pool.query('SELECT id, judul FROM books WHERE id = ?', [id]);
  return rows[0] || null;
}

async function list() {
  const [books] = await pool.query(
    'SELECT id, judul, penulis, kategori, stok, status FROM books ORDER BY id ASC'
  );
  return books;
}

module.exports = { findById, list };
