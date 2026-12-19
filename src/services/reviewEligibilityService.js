const bookEntityService = require('./bookEntityService');
const loanEntityService = require('./loanEntityService');
const reviewEntityService = require('./reviewEntityService');
const { validateReviewInput, detectSpam } = require('../utils/validation');
const ServiceError = require('../utils/serviceError');

function ensurePeminjam(user) {
  if (user.role !== 'peminjam') {
    throw new ServiceError(403, 'Hanya peminjam yang dapat memberikan review buku.');
  }
}

function ensureValidBookId(bookId) {
  if (!bookId || Number.isNaN(Number(bookId))) {
    throw new ServiceError(400, 'Field book_id wajib diisi dan berupa angka.');
  }
}

async function ensureCreateAllowed({ user, bookId, rating, komentar }) {
  ensurePeminjam(user);
  ensureValidBookId(bookId);

  const book = await bookEntityService.findById(bookId);
  if (!book) {
    throw new ServiceError(404, 'Buku tidak ditemukan.');
  }

  const loan = await loanEntityService.findLatestReturned(user.id, bookId);
  if (!loan) {
    throw new ServiceError(
      422,
      'Anda belum dapat mereview buku ini. Review hanya dapat dibuat untuk buku yang pernah Anda pinjam dan telah dikembalikan.'
    );
  }

  const errors = validateReviewInput({ rating, komentar });
  if (errors.length > 0) {
    throw new ServiceError(400, 'Data review tidak valid.', errors);
  }

  const spam = detectSpam(komentar);
  if (spam) {
    throw new ServiceError(422, spam);
  }

  const identical = await reviewEntityService.findIdenticalComment(user.id, komentar);
  if (identical) {
    throw new ServiceError(
      422,
      'Komentar identik dengan review Anda sebelumnya (indikasi spam).'
    );
  }

  return { book, loan };
}

function ensureCanManageReview(user, review, action) {
  if (action === 'update') {
    if (user.role !== 'peminjam' || review.user_id !== user.id) {
      throw new ServiceError(
        403,
        'Hanya peminjam dapat mengubah review milik sendiri.'
      );
    }
    return;
  }

  if (action === 'delete') {
    if (user.role === 'admin') return;
    if (user.role === 'peminjam' && review.user_id === user.id) return;

    throw new ServiceError(
      403,
      'Anda hanya dapat menghapus review milik Anda sendiri.'
    );
  }
}

function ensureValidReviewInput(rating, komentar) {
  const errors = validateReviewInput({ rating, komentar });
  if (errors.length > 0) {
    throw new ServiceError(400, 'Data review tidak valid.', errors);
  }

  const spam = detectSpam(komentar);
  if (spam) {
    throw new ServiceError(422, spam);
  }
}

module.exports = {
  ensureCreateAllowed,
  ensureCanManageReview,
  ensureValidReviewInput,
};
