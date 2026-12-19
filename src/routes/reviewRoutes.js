const express = require('express');
const authenticate = require('../middleware/auth');
const {
  listReviewsByBook,
  getReviewById,
  createReview,
  updateReview,
  deleteReview,
} = require('../controllers/reviewController');

const router = express.Router();

// Semua endpoint modul Review butuh pengguna terautentikasi
router.use(authenticate);

router.get('/', listReviewsByBook);        // UC-02 Melihat Review (per buku)
router.get('/:id', getReviewById);         // Detail satu review
router.post('/', createReview);            // UC-01 Membuat Review
router.put('/:id', updateReview);          // UC-03 Mengubah Review
router.delete('/:id', deleteReview);       // UC-04 Menghapus Review

module.exports = router;
