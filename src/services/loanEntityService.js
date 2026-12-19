const pool = require('../config/db');

async function findLatestReturned(userId, bookId) {
  const [rows] = await pool.query(
    `SELECT id FROM loans
     WHERE user_id = ? AND book_id = ? AND status = 'returned'
     ORDER BY tanggal_kembali DESC LIMIT 1`,
    [userId, bookId]
  );
  return rows[0] || null;
}

module.exports = { findLatestReturned };
