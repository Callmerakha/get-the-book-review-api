-- ============================================================
-- Get The Book - Skema Database
-- Modul: Review Buku (fokus), tabel lain dummy untuk mendukung
-- precondition use case (lihat SRS 4.4 Review Buku).
-- ============================================================

CREATE DATABASE IF NOT EXISTS get_the_book
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE get_the_book;

-- ------------------------------------------------------------
-- Data Pengguna (dummy, untuk modul lain)
-- Catatan: autentikasi di luar scope modul ini, jadi tabel ini
-- hanya menyediakan identitas user untuk header x-user-id.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nama          VARCHAR(100) NOT NULL,
  email         VARCHAR(120) NOT NULL UNIQUE,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  password_hash VARCHAR(255) NULL,
  role          ENUM('peminjam', 'admin') NOT NULL DEFAULT 'peminjam',
  status        ENUM('menunggu_verifikasi', 'aktif', 'nonaktif')
                NOT NULL DEFAULT 'aktif',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP
) ENGINE = InnoDB;

-- ------------------------------------------------------------
-- Data Buku (dummy, untuk modul lain)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS books (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  judul         VARCHAR(200) NOT NULL,
  penulis       VARCHAR(120) NOT NULL,
  kategori      VARCHAR(60)  NOT NULL,
  stok          INT UNSIGNED NOT NULL DEFAULT 0,
  status        ENUM('tersedia', 'sedang_dipinjam', 'habis')
                NOT NULL DEFAULT 'tersedia',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP
) ENGINE = InnoDB;

-- ------------------------------------------------------------
-- Data Peminjaman (dummy, untuk modul lain)
-- Dipakai sebagai precondition FR-02: review hanya boleh dibuat
-- jika peminjam punya riwayat peminjaman buku tersebut yang
-- statusnya 'returned' (dikembalikan & terkonfirmasi).
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS loans (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id      INT UNSIGNED NOT NULL,
  book_id      INT UNSIGNED NOT NULL,
  tanggal_pinjam   DATE NOT NULL,
  due_date         DATE NOT NULL,
  tanggal_kembali  DATE NULL,
  status       ENUM('borrowed', 'returned', 'cancelled')
               NOT NULL DEFAULT 'borrowed',
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
               ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_loans_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_loans_book FOREIGN KEY (book_id) REFERENCES books (id),
  KEY idx_loans_user_book (user_id, book_id, status)
) ENGINE = InnoDB;

-- ------------------------------------------------------------
-- Data Review Buku  >>>  MODUL INI  <<<
-- Atribut mengacu pada DFD Level 1 / Data Model SRS:
-- ID review, ID buku, ID pengguna, rating, ulasan, tanggal.
-- Field `status` menambahkan dukungan moderasi (FR dashboard
-- admin: review baru / dilaporkan / ditahan). Default 'published'.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reviews (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,
  book_id    INT UNSIGNED NOT NULL,
  loan_id    INT UNSIGNED NULL,
  rating     TINYINT UNSIGNED NOT NULL,
  komentar   TEXT NOT NULL,
  status     ENUM('published', 'held', 'removed')
             NOT NULL DEFAULT 'published',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
             ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_reviews_book FOREIGN KEY (book_id) REFERENCES books (id),
  CONSTRAINT fk_reviews_loan FOREIGN KEY (loan_id) REFERENCES loans (id),
  -- FR-02: satu review per buku untuk setiap peminjam
  CONSTRAINT uq_review_user_book UNIQUE (user_id, book_id),
  CONSTRAINT chk_rating CHECK (rating >= 1 AND rating <= 5),
  -- Index pendukung query "lihat review per buku" (use case Melihat)
  KEY idx_reviews_book (book_id, status),
  KEY idx_reviews_user (user_id)
) ENGINE = InnoDB;
