import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { assetUrl } from '../api/client';

function formatMoney(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export default function Products() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/products', { params: { search, page, limit: 12 } })
      .then((res) => {
        setProducts(res.data.products);
        setTotalPages(res.data.totalPages || 1);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, [search, page]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product? This cannot be undone.')) return;
    await api.delete(`/products/${id}`);
    load();
  };

  return (
    <div>
      <div className="toolbar">
        <input
          className="search-input"
          placeholder="Search products…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
        <Link to="/admin/products/new" className="btn btn-primary">+ Add Product</Link>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="empty-state">Loading…</td></tr>}
            {!loading && products.length === 0 && (
              <tr><td colSpan={6} className="empty-state">No products yet. Add your first product.</td></tr>
            )}
            {!loading && products.map((p) => (
              <tr key={p.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 8, overflow: 'hidden', background: '#f1f1f1', flexShrink: 0 }}>
                      {p.images?.[0] && (
                        <img src={assetUrl(p.images[0].url)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      )}
                    </div>
                    <span>{p.title}</span>
                  </div>
                </td>
                <td>{p.category?.name || '—'}</td>
                <td>
                  {p.discountPrice ? (
                    <>
                      <span style={{ textDecoration: 'line-through', color: '#999', marginRight: 6 }}>{formatMoney(p.price)}</span>
                      <span>{formatMoney(p.discountPrice)}</span>
                    </>
                  ) : formatMoney(p.price)}
                </td>
                <td>{p.stock}</td>
                <td><span className={`badge badge-${p.status}`}>{p.status}</span></td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <Link to={`/admin/products/${p.id}`} className="btn btn-outline btn-sm">Edit</Link>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p.id)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="pagination">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button key={p} className={p === page ? 'active' : ''} onClick={() => setPage(p)}>{p}</button>
          ))}
        </div>
      )}
    </div>
  );
}
