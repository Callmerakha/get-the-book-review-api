const reviewTaskService = require('../services/reviewTaskService');

async function listReviewsByBook(req, res, next) {
  try {
    const result = await reviewTaskService.listReviewsByBook(req.query.book_id);
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
}

async function getReviewById(req, res, next) {
  try {
    const result = await reviewTaskService.getReviewById(req.params.id);
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
}

async function createReview(req, res, next) {
  try {
    const { book_id: bookId, rating, komentar } = req.body || {};
    const result = await reviewTaskService.createReview({
      user: req.user,
      bookId,
      rating,
      komentar,
    });
    return res.status(201).json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
}

async function updateReview(req, res, next) {
  try {
    const { rating, komentar } = req.body || {};
    const result = await reviewTaskService.updateReview({
      user: req.user,
      id: req.params.id,
      rating,
      komentar,
    });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
}

async function deleteReview(req, res, next) {
  try {
    const result = await reviewTaskService.deleteReview({
      user: req.user,
      id: req.params.id,
    });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listReviewsByBook,
  getReviewById,
  createReview,
  updateReview,
  deleteReview,
};
