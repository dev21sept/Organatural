import { useEffect, useState } from 'react';
import api, { assetUrl } from '../api/client';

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

export default function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [existingImage, setExistingImage] = useState(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchReviews = () => {
    api.get('/reviews').then((res) => setReviews(res.data)).finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchReviews();
    api.get('/products', { params: { limit: 100 } })
      .then((res) => setProducts(res.data.products || []))
      .catch(() => setProducts([]));
  }, []);

  const clearSelectedImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview('');
  };

  const openAddModal = () => {
    clearSelectedImage();
    setEditingId(null);
    setExistingImage(null);
    setRemoveExistingImage(false);
    setForm({
      ...INITIAL_FORM,
      productId: products[0]?.id ? String(products[0].id) : '',
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (r) => {
    clearSelectedImage();
    setEditingId(r.id);
    setExistingImage(r.image || null);
    setRemoveExistingImage(false);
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
    clearSelectedImage();
    setEditingId(null);
    setExistingImage(null);
    setRemoveExistingImage(false);
    setError('');
    setModalOpen(false);
  };

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveExistingImage(false);
    e.target.value = '';
  };

  const handleRemovePhoto = () => {
    if (imageFile) {
      clearSelectedImage();
    } else if (existingImage) {
      setExistingImage(null);
      setRemoveExistingImage(true);
    }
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
      if (imageFile) fd.append('image', imageFile);
      if (editingId && removeExistingImage) fd.append('removeImage', 'true');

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

  const activePhotoSrc = imagePreview || (existingImage ? assetUrl(existingImage) : '');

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
              <th>Photo</th>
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
            {!loading && reviews.map((r) => (
              <tr key={r.id}>
                <td>{r.Product?.title || '—'}</td>
                <td>{r.customerName}</td>
                <td>
                  {r.image ? (
                    <img
                      src={assetUrl(r.image)}
                      alt=""
                      style={{ width: 42, height: 42, borderRadius: 8, objectFit: 'cover', display: 'block', border: '1px solid #e3e4e6' }}
                    />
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
            ))}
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
                <label>Review Photo (Optional)</label>
                {activePhotoSrc ? (
                  <div className="image-upload-grid" style={{ marginTop: 4 }}>
                    <div className="image-thumb">
                      <img src={activePhotoSrc} alt="Review preview" />
                      <button type="button" className="remove-btn" onClick={handleRemovePhoto} aria-label="Remove photo">
                        ×
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="upload-box" style={{ width: '100%', height: 64, fontSize: 14, gap: 6, marginTop: 4 }}>
                    + Upload Photo
                    <input type="file" accept="image/*" hidden onChange={handleImageSelect} />
                  </label>
                )}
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
    </div>
  );
}
