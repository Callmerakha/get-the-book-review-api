const pool = require('../config/db');

async function findById(id) {
  const [rows] = await pool.query(
    'SELECT id, nama, username, role, status FROM users WHERE id = ?',
    [id]
  );
  return rows[0] || null;
}

module.exports = { findById };
