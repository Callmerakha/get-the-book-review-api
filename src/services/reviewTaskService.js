const bookEntityService = require('./bookEntityService');
const reviewEntityService = require('./reviewEntityService');
const reviewEligibilityService = require('./reviewEligibilityService');
const ServiceError = require('../utils/serviceError');

async function listReviewsByBook(bookId) {
  if (!bookId || Number.isNaN(Number(bookId))) {
    throw new ServiceError(400, 'Parameter query book_id wajib diisi dan berupa angka.');
  }

  const book = await bookEntityService.findById(bookId);
  if (!book) {
    throw new ServiceError(404, 'Buku tidak ditemukan.');
  }

  const reviews = await reviewEntityService.findPublishedByBookId(bookId);
  if (reviews.length === 0) {
    return {
      message: 'Belum ada ulasan untuk buku ini. Jadilah yang pertama memberikan ulasan!',
      data: { book, total: 0, average_rating: null, reviews: [] },
    };
  }

  const avg = reviews.reduce((sum, review) => sum + Number(review.rating), 0) / reviews.length;
  return {
    message: 'Daftar ulasan berhasil dimuat.',
    data: {
      book,
      total: reviews.length,
      average_rating: Number(avg.toFixed(2)),
      reviews,
    },
  };
}

async function getReviewById(id) {
  const review = await reviewEntityService.findDetailById(id);
  if (!review) {
    throw new ServiceError(404, 'Review tidak ditemukan.');
  }

  return {
    message: 'Detail review berhasil dimuat.',
    data: review,
  };
}

async function createReview({ user, bookId, rating, komentar }) {
  const { loan } = await reviewEligibilityService.ensureCreateAllowed({
    user,
    bookId,
    rating,
    komentar,
  });

  try {
    const insertId = await reviewEntityService.create({
      userId: user.id,
      bookId,
      loanId: loan.id,
      rating,
      komentar,
    });
    const review = await reviewEntityService.findDetailById(insertId);
    return {
      message: 'Terima kasih telah memberikan ulasan dan meminjam buku di perpustakaan kami.',
      data: review,
    };
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw new ServiceError(
        409,
        'Anda sudah pernah mereview buku ini. Satu buku hanya dapat direview sekali.'
      );
    }
    throw err;
  }
}

async function updateReview({ user, id, rating, komentar }) {
  const review = await reviewEntityService.findById(id);
  if (!review) {
    throw new ServiceError(404, 'Review tidak ditemukan.');
  }

  reviewEligibilityService.ensureCanManageReview(user, review, 'update');
  reviewEligibilityService.ensureValidReviewInput(rating, komentar);

  await reviewEntityService.update(id, rating, komentar);
  const updated = await reviewEntityService.findDetailById(id);
  return {
    message: 'Review berhasil diperbarui.',
    data: updated,
  };
}

async function deleteReview({ user, id }) {
  const review = await reviewEntityService.findById(id);
  if (!review) {
    throw new ServiceError(404, 'Review tidak ditemukan.');
  }

  reviewEligibilityService.ensureCanManageReview(user, review, 'delete');
  await reviewEntityService.remove(id);
  return {
    message: 'Review berhasil dihapus.',
    data: { id: Number(id) },
  };
}

module.exports = {
  listReviewsByBook,
  getReviewById,
  createReview,
  updateReview,
  deleteReview,
};
