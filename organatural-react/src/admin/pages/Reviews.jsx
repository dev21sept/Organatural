import { useEffect, useState } from 'react';
import api from '../api/client';

export default function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.get('/reviews').then((res) => setReviews(res.data)).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this review?')) return;
    await api.delete(`/reviews/${id}`);
    load();
  };

  return (
    <div>
      <div className="toolbar"><h2 style={{ margin: 0 }}>Reviews</h2></div>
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
