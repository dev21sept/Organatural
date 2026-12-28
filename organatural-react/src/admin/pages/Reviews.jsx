import { useEffect, useState } from 'react';
import api, { assetUrl } from '../api/client';
import PhotoLightbox from '../../components/PhotoLightbox';

const MAX_REVIEW_PHOTOS = 6;

const INITIAL_FORM = {
  productId: '',
  customerName: '',
  rating: '5',
  comment: '',
  date: '',
};

function toDateInputValue(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getReviewPhotos(review) {
  if (Array.isArray(review?.images) && review.images.length) return review.images;
  return review?.image ? [review.image] : [];
}

export default function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [existingImages, setExistingImages] = useState([]);
  const [newImages, setNewImages] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [lightbox, setLightbox] = useState(null);

  const fetchReviews = () => {
    api.get('/reviews').then((res) => setReviews(res.data)).finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchReviews();
    api.get('/products', { params: { limit: 100 } })
      .then((res) => setProducts(res.data.products || []))
      .catch(() => setProducts([]));
  }, []);

  const clearNewImages = (items) => {
    items.forEach((item) => URL.revokeObjectURL(item.preview));
  };

  const openAddModal = () => {
    clearNewImages(newImages);
    setNewImages([]);
    setEditingId(null);
    setExistingImages([]);
    setForm({
      ...INITIAL_FORM,
      productId: products[0]?.id ? String(products[0].id) : '',
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (r) => {
    clearNewImages(newImages);
    setNewImages([]);
    setEditingId(r.id);
    setExistingImages(getReviewPhotos(r));
    setForm({
      productId: r.productId ? String(r.productId) : '',
      customerName: r.customerName || '',
      rating: String(r.rating || 5),
      comment: r.comment || '',
      date: toDateInputValue(r.createdAt),
    });
    setError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    clearNewImages(newImages);
    setNewImages([]);
    setEditingId(null);
    setExistingImages([]);
    setError('');
    setModalOpen(false);
  };

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    const remainingSlots = MAX_REVIEW_PHOTOS - (existingImages.length + newImages.length);
    if (remainingSlots <= 0) return;
    const picked = files.slice(0, remainingSlots).map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setNewImages((prev) => [...prev, ...picked]);
  };

  const removeExistingPhoto = (url) => {
    setExistingImages((prev) => prev.filter((item) => item !== url));
  };

  const removeNewPhoto = (idx) => {
    setNewImages((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('productId', form.productId);
      fd.append('customerName', form.customerName.trim());
      fd.append('rating', form.rating);
      fd.append('comment', form.comment.trim());
      if (form.date) fd.append('date', form.date);
      if (editingId) fd.append('keptImages', JSON.stringify(existingImages));
      newImages.forEach((item) => fd.append('images', item.file));

      if (editingId) {
        await api.put(`/reviews/admin/${editingId}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await api.post('/reviews/admin', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      closeModal();
      setLoading(true);
      fetchReviews();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save review');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this review?')) return;
    await api.delete(`/reviews/${id}`);
    setLoading(true);
    fetchReviews();
  };

  const modalPhotos = [...existingImages, ...newImages.map((n) => n.preview)];
  const totalSelected = modalPhotos.length;

  return (
    <div>
      <div className="toolbar">
        <h2 style={{ margin: 0 }}>Reviews</h2>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          + Add Review
        </button>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Customer</th>
              <th>Photos</th>
              <th>Rating</th>
              <th>Comment</th>
              <th>Date</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="empty-state">Loading…</td></tr>}
            {!loading && reviews.length === 0 && (
              <tr><td colSpan={7} className="empty-state">No reviews yet</td></tr>
            )}
            {!loading && reviews.map((r) => {
              const photos = getReviewPhotos(r);
              return (
                <tr key={r.id}>
                  <td>{r.Product?.title || '—'}</td>
                  <td>{r.customerName}</td>
                  <td>
                    {photos.length ? (
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', maxWidth: 145 }}>
                        {photos.map((url, idx) => (
                          <button
                            key={url + idx}
                            type="button"
                            onClick={() => setLightbox({ images: photos, index: idx })}
                            style={{ padding: 0, border: 'none', background: 'none', cursor: 'pointer' }}
                            aria-label={`View review photo ${idx + 1}`}
                          >
                            <img
                              src={assetUrl(url)}
                              alt=""
                              style={{ width: 40, height: 40, borderRadius: 6, objectFit: 'cover', display: 'block', border: '1px solid #e3e4e6' }}
                            />
                          </button>
                        ))}
                      </div>
                    ) : '—'}
                  </td>
                  <td>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</td>
                  <td style={{ maxWidth: 260 }}>{r.comment || '—'}</td>
                  <td>{new Date(r.createdAt).toLocaleDateString('en-IN')}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditModal(r)}>
                        Edit
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(r.id)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="review-modal-title">
          <div className="modal">
            <h3 id="review-modal-title" style={{ margin: '0 0 16px' }}>
              {editingId ? 'Edit Product Review' : 'Add Product Review'}
            </h3>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <label>Product</label>
                <select
                  required
                  value={form.productId}
                  onChange={(e) => setForm({ ...form, productId: e.target.value })}
                >
                  <option value="">— Select product —</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
              </div>

              <div className="form-row">
                <label>Customer Name</label>
                <input
                  required
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  placeholder="e.g. Khush Patidar"
                />
              </div>

              <div className="form-grid">
                <div className="form-row">
                  <label>Rating</label>
                  <select
                    value={form.rating}
                    onChange={(e) => setForm({ ...form, rating: e.target.value })}
                  >
                    <option value="5">5 ★ (Excellent)</option>
                    <option value="4">4 ★ (Good)</option>
                    <option value="3">3 ★ (Average)</option>
                    <option value="2">2 ★ (Fair)</option>
                    <option value="1">1 ★ (Poor)</option>
                  </select>
                </div>

                <div className="form-row">
                  <label>Date</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-row">
                <label>Comment</label>
                <textarea
                  rows={3}
                  value={form.comment}
                  onChange={(e) => setForm({ ...form, comment: e.target.value })}
                  placeholder="Customer feedback…"
                />
              </div>

              <div className="form-row">
                <label>Review Photos (Optional, up to {MAX_REVIEW_PHOTOS})</label>
                <div className="image-upload-grid" style={{ marginTop: 6 }}>
                  {existingImages.map((url, idx) => (
                    <div className="image-thumb" key={url + idx}>
                      <img
                        src={assetUrl(url)}
                        alt={`Review photo ${idx + 1}`}
                        onClick={() => setLightbox({ images: modalPhotos, index: idx })}
                        style={{ cursor: 'pointer' }}
                      />
                      <button
                        type="button"
                        className="remove-btn"
                        onClick={() => removeExistingPhoto(url)}
                        aria-label="Remove photo"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {newImages.map((item, idx) => (
                    <div className="image-thumb" key={item.preview}>
                      <img
                        src={item.preview}
                        alt={`New review photo ${idx + 1}`}
                        onClick={() => setLightbox({ images: modalPhotos, index: existingImages.length + idx })}
                        style={{ cursor: 'pointer' }}
                      />
                      <button
                        type="button"
                        className="remove-btn"
                        onClick={() => removeNewPhoto(idx)}
                        aria-label="Remove photo"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {totalSelected < MAX_REVIEW_PHOTOS && (
                    <label className="upload-box" title="Add photos">
                      +
                      <input type="file" accept="image/*" multiple hidden onChange={handleImageSelect} />
                    </label>
                  )}
                </div>
              </div>

              {error && <div className="error-text">{error}</div>}

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 18 }}>
                <button type="button" className="btn btn-outline" onClick={closeModal} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving…' : editingId ? 'Update Review' : 'Save Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PhotoLightbox
        images={lightbox?.images || []}
        index={lightbox?.index || 0}
        onIndexChange={(idx) => setLightbox((prev) => (prev ? { ...prev, index: idx } : prev))}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}
