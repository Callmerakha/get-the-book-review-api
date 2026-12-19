const pool = require('../config/db');

const SELECT_REVIEW = `
  SELECT r.id, r.user_id, r.book_id, r.loan_id, r.rating, r.komentar,
         r.status, r.created_at, r.updated_at,
         u.nama  AS penulis,
         b.judul AS judul_buku
  FROM reviews r
  JOIN users u ON u.id = r.user_id
  JOIN books b ON b.id = r.book_id
`;

async function findById(id) {
  const [rows] = await pool.query('SELECT * FROM reviews WHERE id = ?', [id]);
  return rows[0] || null;
}

async function findDetailById(id) {
  const [rows] = await pool.query(`${SELECT_REVIEW} WHERE r.id = ?`, [id]);
  return rows[0] || null;
}

async function findPublishedByBookId(bookId) {
  const [rows] = await pool.query(
    `${SELECT_REVIEW} WHERE r.book_id = ? AND r.status = 'published'
     ORDER BY r.created_at DESC`,
    [bookId]
  );
  return rows;
}

async function findIdenticalComment(userId, komentar) {
  const [rows] = await pool.query(
    'SELECT id FROM reviews WHERE user_id = ? AND LOWER(TRIM(komentar)) = LOWER(TRIM(?))',
    [userId, komentar]
  );
  return rows[0] || null;
}

async function create({ userId, bookId, loanId, rating, komentar }) {
  const [result] = await pool.query(
    `INSERT INTO reviews (user_id, book_id, loan_id, rating, komentar)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, bookId, loanId, Number(rating), String(komentar).trim()]
  );
  return result.insertId;
}

async function update(id, rating, komentar) {
  await pool.query(
    'UPDATE reviews SET rating = ?, komentar = ? WHERE id = ?',
    [Number(rating), String(komentar).trim(), id]
  );
}

async function remove(id) {
  await pool.query('DELETE FROM reviews WHERE id = ?', [id]);
}

module.exports = {
  findById,
  findDetailById,
  findPublishedByBookId,
  findIdenticalComment,
  create,
  update,
  remove,
};
