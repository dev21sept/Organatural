import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { assetUrl } from '../api/client';

export default function CollectionsList() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data)).finally(() => setLoading(false));
  }, []);

  return (
    <div className="section">
      <div className="section-heading">
        <h2>Shop by Category</h2>
        <p>Find exactly what you're looking for</p>
      </div>

      {loading && <div className="empty-state">Loading…</div>}
      {!loading && categories.length === 0 && (
        <div className="empty-state">No categories yet. Add some from the admin panel.</div>
      )}

      <div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 24 }}>
        {categories.map((c) => (
          <Link to={`/collections/all?category=${c.id}`} key={c.id} className="product-card">
            <div className="thumb" style={{ aspectRatio: '4/3' }}>
              {c.image && <img src={assetUrl(c.image)} alt={c.name} />}
            </div>
            <h3 style={{ textAlign: 'center', fontSize: 16 }}>{c.name}</h3>
          </Link>
        ))}
      </div>
    </div>
  );
}
