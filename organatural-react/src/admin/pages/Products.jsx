import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { assetUrl } from '../api/client';
import Pagination from '../components/Pagination';

function formatMoney(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export default function Products() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/products', { params: { search, page, limit } })
      .then((res) => {
        setProducts(res.data.products);
        setTotalPages(res.data.totalPages || 1);
        setTotal(res.data.total || 0);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, [search, page, limit]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product? This cannot be undone.')) return;
    await api.delete(`/products/${id}`);
    load();
  };

  const handleSortOrderChange = async (product, rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    const nextVal = trimmed === '' ? null : Number(trimmed);
    if (nextVal !== null && !Number.isFinite(nextVal)) return;
    if ((product.sortOrder ?? null) === nextVal) return;
    await api.patch(`/products/${product.id}/sort-order`, { sortOrder: nextVal });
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
            <tr><th>Serial</th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="empty-state">Loading…</td></tr>}
            {!loading && products.length === 0 && (
              <tr><td colSpan={7} className="empty-state">No products yet. Add your first product.</td></tr>
            )}
            {!loading && products.map((p) => (
              <tr key={p.id}>
                <td style={{ width: 82 }}>
                  <input
                    key={`${p.id}-${p.sortOrder ?? 'empty'}`}
                    type="number"
                    min="1"
                    defaultValue={p.sortOrder ?? ''}
                    placeholder="—"
                    aria-label={`Serial order for ${p.title}`}
                    onBlur={(e) => handleSortOrderChange(p, e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                    style={{ width: 64, padding: '4px 6px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 13 }}
                  />
                </td>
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

      <Pagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        limit={limit}
        onLimitChange={(l) => { setLimit(l); setPage(1); }}
        total={total}
      />
    </div>
  );
}
