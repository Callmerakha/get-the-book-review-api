-- ============================================================
-- Seed data dummy Get The Book
-- Data cukup untuk mengetes seluruh use case modul Review Buku,
-- termasuk alternate & exceptional flow-nya.
-- ============================================================

USE get_the_book;

-- Bersihkan data lama (urutan hapus menghormati foreign key)
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE reviews;
TRUNCATE TABLE loans;
TRUNCATE TABLE books;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;

-- ------------------------------------------------------------
-- Data Pengguna
-- ------------------------------------------------------------
INSERT INTO users (id, nama, email, username, role, status) VALUES
(1, 'Rakha Aldo',      'rakha@example.com',  'rakha',   'peminjam', 'aktif'),
(2, 'Budi Santoso',    'budi@example.com',   'budi',    'peminjam', 'aktif'),
(3, 'Siti Lestari',    'siti@example.com',   'siti',    'peminjam', 'aktif'),
(4, 'administrator - admin', 'admin@example.com', 'admin', 'admin', 'aktif');

-- ------------------------------------------------------------
-- Data Buku
-- ------------------------------------------------------------
INSERT INTO books (id, judul, penulis, kategori, stok, status) VALUES
(1, 'Laskar Pelangi',        'Andrea Hirata',    'Fiksi',        5, 'tersedia'),
(2, 'Bumi Manusia',          'Pramoedya Ananta Toer', 'Fiksi', 3, 'tersedia'),
(3, 'Sapiens',               'Yuval Noah Harari', 'Nonfiksi',    2, 'sedang_dipinjam'),
(4, 'Clean Code',            'Robert C. Martin', 'Teknologi',    4, 'tersedia'),
(5, 'Algoritma Pemrograman', 'Rinaldi Munir',    'Teknologi',    0, 'habis');

-- ------------------------------------------------------------
-- Data Peminjaman
-- rakha  : pernah pinjam & kembalikan buku 1 dan 2 (eligible review)
--          + sedang meminjam buku 3 (belum eligible)
-- budi   : pernah pinjam & kembalikan buku 1 (eligible)
-- siti   : tidak punya riwayat peminjaman sama sekali (tidak eligible)
-- ------------------------------------------------------------
INSERT INTO loans (id, user_id, book_id, tanggal_pinjam, due_date, tanggal_kembali, status) VALUES
(1, 1, 1, '2026-10-01', '2026-10-15', '2026-10-12', 'returned'),
(2, 1, 2, '2026-10-05', '2026-10-19', '2026-10-18', 'returned'),
(3, 1, 3, '2026-11-20', '2026-12-04', NULL,         'borrowed'),
(4, 2, 1, '2026-10-20', '2026-11-03', '2026-11-01', 'returned'),
(5, 2, 4, '2026-11-01', '2026-11-15', '2026-11-10', 'returned');

-- ------------------------------------------------------------
-- Data Review yang sudah ada
-- ------------------------------------------------------------
INSERT INTO reviews (user_id, book_id, loan_id, rating, komentar) VALUES
(1, 1, 1, 5, 'Novel yang sangat inspiratif, bikin semangat belajar lagi. Ceritanya ringan tapi dalam.'),
(2, 1, 4, 4, 'Bagus, walau agak lambat di beberapa bagian. Tetap layak baca ulang.');

-- Loan id 3 (masih dipinjam) sengaja TIDAK punya review.
