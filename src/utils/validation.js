// Validasi input & aturan bisnis modul Review Buku.
// Angka-angka di sini adalah KEPUTUSAN IMPLEMENTASI yang mengisi
// celah SRS (lihat README bagian "Keputusan Desain"):
//   - rating  : bilangan bulat 1-5 (tanpa setengah bintang)
//   - komentar: 10 sampai 1000 karakter
//   - spam    : komentar identik dengan review user lain (mana pun
//               bukunya) atau rasio karakter non-alfanumerik > 30%

const MIN_COMMENT = 10;
const MAX_COMMENT = 1000;
const MAX_SYMBOL_RATIO = 0.3;

/**
 * Memvalidasi rating & komentar sebuah review.
 * Mengembalikan array berisi pesan-pesan kesalahan (kosong = valid).
 */
function validateReviewInput({ rating, komentar }) {
  const errors = [];

  // --- Rating ---
  if (rating === undefined || rating === null || rating === '') {
    errors.push('Rating wajib diisi. Silakan pilih rating terlebih dahulu.');
  } else {
    const r = Number(rating);
    if (!Number.isInteger(r)) {
      errors.push('Rating harus berupa bilangan bulat.');
    } else if (r < 1 || r > 5) {
      errors.push('Rating harus bernilai antara 1 sampai 5.');
    }
  }

  // --- Komentar ---
  if (komentar === undefined || komentar === null || String(komentar).trim() === '') {
    errors.push('Komentar ulasan wajib diisi.');
  } else {
    const text = String(komentar);
    if (text.trim().length < MIN_COMMENT) {
      errors.push(`Komentar terlalu pendek (minimal ${MIN_COMMENT} karakter).`);
    }
    if (text.length > MAX_COMMENT) {
      errors.push(`Komentar terlalu panjang (maksimal ${MAX_COMMENT} karakter).`);
    }
  }

  return errors;
}

/**
 * Deteksi indikasi spam (FR-03):
 *  1. Karakter sama berulang beruntun lebih dari 10 kali
 *  2. Rasio karakter non-alfanumerik melebihi batas
 * Mengembalikan pesal spam (string) atau null jika bersih.
 */
function detectSpam(komentar) {
  const text = String(komentar);

  if (/(.)\1{10,}/.test(text)) {
    return 'Komentar mengandung karakter berulang berlebihan (indikasi spam).';
  }

  const nonAlphaNum = text.replace(/[A-Za-z0-9\s.,!?'-]/g, '').length;
  if (text.length > 0 && nonAlphaNum / text.length > MAX_SYMBOL_RATIO) {
    return 'Komentar mengandung terlalu banyak simbol/karakter tidak wajar (indikasi spam).';
  }

  return null;
}

module.exports = {
  validateReviewInput,
  detectSpam,
  MIN_COMMENT,
  MAX_COMMENT,
};
