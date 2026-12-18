import { useEffect, useState } from 'react';
import api from '../api/client';

const EMPTY_FORM = { productId: '', customerName: '', rating: 5, comment: '', date: '' };

export default function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState('');

  const load = () => {
    setLoading(true);
    api.get('/reviews').then((res) => setReviews(res.data)).finally(() => setLoading(false));
  };

  useEffect(load, []);
  useEffect(() => {
    api.get('/products', { params: { limit: 200 } }).then((res) => setProducts(res.data.products));
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this review?')) return;
    await api.delete(`/reviews/${id}`);
    load();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.productId || !form.customerName.trim()) {
      setError('Product and customer name are required');
      return;
    }
    setSaving(true);
    try {
      await api.post('/reviews/admin', form);
      setForm(EMPTY_FORM);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add review');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedBulk = async () => {
    if (!window.confirm('This adds a large batch of reviews across products (one-time only). Continue?')) return;
    setSeeding(true);
    setSeedMessage('');
    try {
      const res = await api.post('/reviews/admin/seed-bulk');
      setSeedMessage(`Done: ${res.data.summary.reduce((sum, s) => sum + s.added, 0)} reviews added.`);
      load();
    } catch (err) {
      setSeedMessage(err.response?.data?.message || 'Failed to seed reviews');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div>
      <div className="toolbar">
        <h2 style={{ margin: 0 }}>Reviews</h2>
        <button type="button" className="btn btn-outline btn-sm" onClick={handleSeedBulk} disabled={seeding}>
          {seeding ? 'Seeding…' : 'Seed Bulk Reviews (one-time)'}
        </button>
      </div>
      {seedMessage && <div className="card card-pad" style={{ marginBottom: 18 }}>{seedMessage}</div>}

      <div className="card card-pad" style={{ marginBottom: 18 }}>
        <h3 className="section-title">Add a review</h3>
        {error && <div className="error-text">{error}</div>}
        <form onSubmit={handleSubmit} className="form-grid" style={{ alignItems: 'end' }}>
          <div className="form-row">
            <label>Product</label>
            <select value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}>
              <option value="">— Select product —</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </div>
          <div className="form-row">
            <label>Customer name</label>
            <input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="e.g. Priya S." />
          </div>
          <div className="form-row">
            <label>Date (optional)</label>
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="form-row">
            <label>Rating</label>
            <select value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)}{'☆'.repeat(5 - n)}</option>)}
            </select>
          </div>
          <div className="form-row" style={{ gridColumn: '1 / -1' }}>
            <label>Comment</label>
            <textarea rows={2} value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} placeholder="What they said about the product" />
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Adding…' : '+ Add Review'}</button>
        </form>
      </div>

      <div className="card">
        <table>
          <thead><tr><th>Product</th><th>Customer</th><th>Rating</th><th>Comment</th><th>Date</th><th></th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="empty-state">Loading…</td></tr>}
            {!loading && reviews.length === 0 && <tr><td colSpan={6} className="empty-state">No reviews yet</td></tr>}
            {!loading && reviews.map((r) => (
              <tr key={r.id}>
                <td>{r.Product?.title || '—'}</td>
                <td>{r.customerName}</td>
                <td>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</td>
                <td style={{ maxWidth: 280 }}>{r.comment}</td>
                <td>{new Date(r.createdAt).toLocaleDateString('en-IN')}</td>
                <td><button className="btn btn-danger btn-sm" onClick={() => handleDelete(r.id)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
