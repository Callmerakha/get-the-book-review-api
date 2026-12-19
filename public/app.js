// Frontend modul Review Buku (terhubung ke REST API di origin yang sama)

const DEMO_USERS = {
  1: { id: 1, role: 'peminjam', hint: 'Pernah pinjam & kembali buku 1, 2; sedang pinjam buku 3' },
  2: { id: 2, role: 'peminjam', hint: 'Pernah pinjam & kembali buku 1, 4' },
  3: { id: 3, role: 'peminjam', hint: 'Tidak punya riwayat pinjam (uji FR-02)' },
  4: { id: 4, role: 'admin', hint: 'Administrator — hanya dapat menghapus review semua pengguna' },
};

const state = {
  userId: 1,
  books: [],
  selectedBookId: null,
  editingReviewId: null,
};

const els = {
  userSelect: document.getElementById('userSelect'),
  userHint: document.getElementById('userHint'),
  bookList: document.getElementById('bookList'),
  bookSummary: document.getElementById('bookSummary'),
  alertBox: document.getElementById('alertBox'),
  createForm: document.getElementById('createReviewForm'),
  createStarPicker: document.getElementById('createStarPicker'),
  createRating: document.getElementById('createRating'),
  createComment: document.getElementById('createComment'),
  createCharCount: document.getElementById('createCharCount'),
  reviewList: document.getElementById('reviewList'),
  reviewCountBadge: document.getElementById('reviewCountBadge'),
  refreshBtn: document.getElementById('refreshBtn'),
};

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (key === 'className') node.className = val;
    else if (key.startsWith('on') && typeof val === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), val);
    } else if (val !== null && val !== undefined) {
      node.setAttribute(key, val);
    }
  }
  for (const child of children) {
    if (child === null || child === undefined) continue;
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

function showConfirmModal(message) {
  return new Promise((resolve) => {
    const modal = document.getElementById('confirmModal');
    const msgEl = document.getElementById('confirmMessage');
    const okBtn = document.getElementById('confirmOkBtn');
    const cancelBtn = document.getElementById('confirmCancelBtn');

    if (!modal || !okBtn || !cancelBtn) {
      resolve(window.confirm(message));
      return;
    }

    if (msgEl && message) msgEl.textContent = message;
    modal.classList.remove('hidden');

    function cleanup(result) {
      modal.classList.add('hidden');
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
      modal.removeEventListener('click', onBackdrop);
      document.removeEventListener('keydown', onKeydown);
      resolve(result);
    }

    function onOk() { cleanup(true); }
    function onCancel() { cleanup(false); }
    function onBackdrop(e) { if (e.target === modal) cleanup(false); }
    function onKeydown(e) { if (e.key === 'Escape') cleanup(false); }

    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
    modal.addEventListener('click', onBackdrop);
    document.addEventListener('keydown', onKeydown);
  });
}

async function apiRequest(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-user-id': String(state.userId),
      ...(options.headers || {}),
    },
  });
  const payload = await res.json();
  return { status: res.status, ok: res.ok, payload };
}

function showAlert({ ok, status, message, errors = [] }) {
  els.alertBox.innerHTML = '';
  els.alertBox.className = `alert ${ok ? 'success' : 'error'}`;

  const head = el(
    'div',
    { className: 'alert-head' },
    el('span', { className: 'status-pill' }, `HTTP ${status}`),
    el('span', {}, message || (ok ? 'Berhasil.' : 'Permintaan gagal.'))
  );
  els.alertBox.appendChild(head);

  if (Array.isArray(errors) && errors.length > 0) {
    const list = el('ul');
    for (const errMsg of errors) {
      list.appendChild(el('li', {}, errMsg));
    }
    els.alertBox.appendChild(list);
  }
}

function hideAlert() {
  els.alertBox.className = 'alert hidden';
  els.alertBox.innerHTML = '';
}

function renderStarPicker(container, initialRating, onChange) {
  let current = Number(initialRating) || 5;

  function draw() {
    container.innerHTML = '';
    for (let i = 1; i <= 5; i += 1) {
      const btn = el(
        'button',
        {
          type: 'button',
          className: `star-btn ${i <= current ? 'filled' : ''}`,
          'aria-label': `${i} bintang`,
          onClick: () => {
            current = i;
            onChange(current);
            draw();
          },
        },
        '★'
      );
      container.appendChild(btn);
    }
    container.appendChild(el('span', { className: 'star-label' }, `${current} / 5`));
  }

  draw();
}

function formatStars(rating) {
  const n = Math.max(0, Math.min(5, Number(rating) || 0));
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}

function formatDate(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function renderUserHint() {
  const user = DEMO_USERS[state.userId];
  els.userHint.textContent = user ? user.hint : '';
}

function renderBooks() {
  els.bookList.innerHTML = '';
  if (state.books.length === 0) {
    els.bookList.appendChild(el('p', { className: 'muted' }, 'Belum ada data buku.'));
    return;
  }

  for (const book of state.books) {
    const item = el(
      'button',
      {
        type: 'button',
        className: `book-item ${book.id === state.selectedBookId ? 'active' : ''}`,
        onClick: () => {
          state.selectedBookId = book.id;
          state.editingReviewId = null;
          hideAlert();
          renderBooks();
          loadReviews();
        },
      },
      el('div', { className: 'book-item-title' }, `${book.id}. ${book.judul}`),
      el('div', { className: 'book-item-meta' }, `${book.penulis} · ${book.kategori}`)
    );
    els.bookList.appendChild(item);
  }
}

function renderBookSummary(data) {
  const bookMeta = state.books.find((b) => b.id === state.selectedBookId) || data.book;
  const avgText = data.average_rating !== null ? `${data.average_rating} / 5 ★` : 'Belum ada';

  els.bookSummary.innerHTML = '';
  els.bookSummary.appendChild(
    el(
      'div',
      { className: 'book-summary-top' },
      el(
        'div',
        {},
        el('h2', {}, bookMeta.judul),
        el(
          'div',
          { className: 'book-meta-row' },
          el('span', { className: 'book-author' }, bookMeta.penulis || ''),
          el('span', { className: 'meta-sep' }, '·'),
          el('span', { className: 'book-genre-pill' }, bookMeta.kategori || '')
        )
      ),
      el(
        'div',
        { className: 'rating-box' },
        el('div', { className: 'rating-score' }, avgText),
        el('div', { className: 'rating-sub' }, `${data.total} ulasan terbit`)
      )
    )
  );
}

function canEditReview(review) {
  const user = DEMO_USERS[state.userId];
  return user && user.role === 'peminjam' && review.user_id === user.id;
}

function canDeleteReview(review) {
  const user = DEMO_USERS[state.userId];
  return user && (user.role === 'admin' || review.user_id === user.id);
}

function renderReviews(data) {
  els.reviewCountBadge.textContent = `${data.total} ulasan`;
  els.reviewList.innerHTML = '';

  if (!data.reviews || data.reviews.length === 0) {
    els.reviewList.appendChild(
      el(
        'p',
        { className: 'muted' },
        'Belum ada ulasan untuk buku ini. Jadilah yang pertama memberikan ulasan!'
      )
    );
    return;
  }

  for (const review of data.reviews) {
    const isSelf = review.user_id === state.userId;
    const isEditing = state.editingReviewId === review.id;

    const authorBlock = el(
      'div',
      { className: 'review-author' },
      el('span', {}, review.penulis),
      isSelf ? el('span', { className: 'badge badge-self' }, 'Anda') : null
    );

    const actions = el('div', { className: 'review-actions' });
    if (!isEditing) {
      if (canEditReview(review)) {
        actions.appendChild(
          el(
            'button',
            {
              type: 'button',
              className: 'btn btn-ghost btn-sm',
              onClick: () => {
                state.editingReviewId = review.id;
                renderReviews(data);
              },
            },
            'Edit'
          )
        );
      }
      if (canDeleteReview(review)) {
        actions.appendChild(
          el(
            'button',
            {
              type: 'button',
              className: 'btn btn-danger btn-sm',
              onClick: () => handleDeleteReview(review.id),
            },
            'Hapus'
          )
        );
      }
    }

    const card = el(
      'article',
      { className: 'review-card' },
      el(
        'div',
        { className: 'review-head' },
        authorBlock,
        el('span', { className: 'review-stars', title: `${review.rating} dari 5` }, formatStars(review.rating))
      ),
      el('p', { className: 'review-body' }, review.komentar),
      el(
        'div',
        { className: 'review-foot' },
        el('span', { className: 'muted small' }, `Review #${review.id} · ${formatDate(review.updated_at)}`),
        actions
      )
    );

    if (isEditing) {
      card.appendChild(buildEditBox(review));
    }

    els.reviewList.appendChild(card);
  }
}

function buildEditBox(review) {
  let editRating = Number(review.rating);
  const starHolder = el('div', { className: 'star-picker' });
  renderStarPicker(starHolder, editRating, (val) => {
    editRating = val;
  });

  const textarea = el('textarea', { rows: '3' });
  textarea.value = review.komentar;

  const saveBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn btn-primary btn-sm',
      onClick: () => handleUpdateReview(review.id, editRating, textarea.value),
    },
    'Simpan Perubahan'
  );

  const cancelBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn btn-ghost btn-sm',
      onClick: () => {
        state.editingReviewId = null;
        loadReviews();
      },
    },
    'Batal'
  );

  return el(
    'div',
    { className: 'edit-box' },
    starHolder,
    textarea,
    el('div', { className: 'review-actions' }, saveBtn, cancelBtn)
  );
}

async function loadBooks() {
  try {
    const { ok, status, payload } = await apiRequest('/api/books');
    if (!ok) {
      showAlert({ ok: false, status, message: payload.message });
      return;
    }
    state.books = payload.data || [];
    if (state.books.length > 0 && !state.books.some((b) => b.id === state.selectedBookId)) {
      state.selectedBookId = state.books[0].id;
    }
    renderBooks();
    if (state.selectedBookId) {
      await loadReviews();
    }
  } catch (err) {
    showAlert({ ok: false, status: 'ERR', message: `Gagal memuat buku: ${err.message}` });
  }
}

async function loadReviews() {
  if (!state.selectedBookId) return;
  try {
    const { ok, status, payload } = await apiRequest(`/api/reviews?book_id=${state.selectedBookId}`);
    if (!ok) {
      showAlert({ ok: false, status, message: payload.message });
      return;
    }
    renderBookSummary(payload.data);
    renderReviews(payload.data);
  } catch (err) {
    showAlert({ ok: false, status: 'ERR', message: `Gagal memuat review: ${err.message}` });
  }
}

async function handleCreateReview(event) {
  event.preventDefault();
  if (!state.selectedBookId) return;

  try {
    const { ok, status, payload } = await apiRequest('/api/reviews', {
      method: 'POST',
      body: JSON.stringify({
        book_id: state.selectedBookId,
        rating: Number(els.createRating.value),
        komentar: els.createComment.value,
      }),
    });

    showAlert({ ok, status, message: payload.message, errors: payload.errors });
    if (ok) {
      els.createComment.value = '';
      updateCharCount();
      await loadReviews();
    }
  } catch (err) {
    showAlert({ ok: false, status: 'ERR', message: `Gagal mengirim review: ${err.message}` });
  }
}

async function handleUpdateReview(reviewId, rating, komentar) {
  try {
    const { ok, status, payload } = await apiRequest(`/api/reviews/${reviewId}`, {
      method: 'PUT',
      body: JSON.stringify({ rating, komentar }),
    });

    showAlert({ ok, status, message: payload.message, errors: payload.errors });
    if (ok) {
      state.editingReviewId = null;
      await loadReviews();
    }
  } catch (err) {
    showAlert({ ok: false, status: 'ERR', message: `Gagal memperbarui review: ${err.message}` });
  }
}

async function handleDeleteReview(reviewId) {
  const confirmed = await showConfirmModal('Yakin ingin menghapus review ini secara permanen? Tindakan ini tidak dapat dibatalkan.');
  if (!confirmed) return;

  try {
    const { ok, status, payload } = await apiRequest(`/api/reviews/${reviewId}`, {
      method: 'DELETE',
    });

    showAlert({ ok, status, message: payload.message });
    if (ok) {
      await loadReviews();
    }
  } catch (err) {
    showAlert({ ok: false, status: 'ERR', message: `Gagal menghapus review: ${err.message}` });
  }
}

function updateCharCount() {
  const len = els.createComment.value.length;
  els.createCharCount.textContent = `${len} / 1000`;
}

function updateRoleUI() {
  const user = DEMO_USERS[state.userId];
  const writeReviewCard = els.createForm.closest('.write-review-card');
  if (writeReviewCard) {
    writeReviewCard.classList.toggle('hidden', user?.role === 'admin');
  }
}

function init() {
  renderUserHint();
  renderStarPicker(els.createStarPicker, els.createRating.value, (val) => {
    els.createRating.value = String(val);
  });
  updateCharCount();

  els.userSelect.addEventListener('change', () => {
    state.userId = Number(els.userSelect.value);
    state.editingReviewId = null;
    hideAlert();
    renderUserHint();
    updateRoleUI();
    loadReviews();
  });

  els.createComment.addEventListener('input', updateCharCount);
  els.createForm.addEventListener('submit', handleCreateReview);
  els.refreshBtn.addEventListener('click', () => {
    hideAlert();
    loadBooks();
  });

  loadBooks();
  updateRoleUI();
}

init();