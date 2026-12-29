import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { assetUrl } from '../api/client';
import Pagination from '../components/Pagination';

function formatMoney(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

function SixDotsIcon() {
  return (
    <svg width="14" height="18" viewBox="0 0 14 18" fill="currentColor" aria-hidden="true">
      <circle cx="4" cy="3" r="1.5" />
      <circle cx="10" cy="3" r="1.5" />
      <circle cx="4" cy="9" r="1.5" />
      <circle cx="10" cy="9" r="1.5" />
      <circle cx="4" cy="15" r="1.5" />
      <circle cx="10" cy="15" r="1.5" />
    </svg>
  );
}

export default function Products() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [draggingId, setDraggingId] = useState(null);
  const [savingOrder, setSavingOrder] = useState(false);

  const rowRefs = useRef(new Map());
  const productsRef = useRef([]);
  useEffect(() => {
    productsRef.current = products;
  }, [products]);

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

  const canReorder = !search.trim() && !loading && products.length > 1;

  const startDrag = (e, productId) => {
    if (!canReorder) return;
    e.preventDefault();

    const initialSnapshot = productsRef.current;
    const initialIds = initialSnapshot.map((p) => p.id);
    setDraggingId(productId);

    const handlePointerMove = (moveEvent) => {
      const y = moveEvent.clientY;
      const list = productsRef.current;
      const currentIdx = list.findIndex((p) => p.id === productId);
      if (currentIdx === -1) return;

      let targetIdx = currentIdx;
      for (let idx = 0; idx < list.length; idx += 1) {
        if (idx === currentIdx) continue;
        const rowEl = rowRefs.current.get(list[idx].id);
        if (!rowEl) continue;
        const rect = rowEl.getBoundingClientRect();
        if (idx < currentIdx && y < rect.top + rect.height * 0.6) {
          targetIdx = idx;
          break;
        }
        if (idx > currentIdx && y > rect.top + rect.height * 0.4) {
          targetIdx = idx;
        }
      }

      if (targetIdx !== currentIdx) {
        setProducts((prev) => {
          const from = prev.findIndex((p) => p.id === productId);
          if (from === -1 || from === targetIdx) return prev;
          const next = [...prev];
          const [moved] = next.splice(from, 1);
          next.splice(targetIdx, 0, moved);
          return next;
        });
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      setDraggingId(null);
    };

    const handlePointerUp = async () => {
      cleanup();
      const finalList = productsRef.current;
      const finalIds = finalList.map((p) => p.id);
      const changed = finalIds.some((id, idx) => id !== initialIds[idx]);
      if (!changed) return;

      setSavingOrder(true);
      try {
        const offset = (page - 1) * limit;
        try {
          await api.put('/products/reorder', { orderedIds: finalIds, offset });
        } catch (err) {
          if (err?.response?.status === 404) {
            await Promise.all(
              finalList.map((p, idx) => api.patch(`/products/${p.id}/sort-order`, { sortOrder: offset + idx + 1 }))
            );
          } else {
            throw err;
          }
        }
      } catch {
        setProducts(initialSnapshot);
      } finally {
        setSavingOrder(false);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {savingOrder && <span style={{ fontSize: 13, color: '#777' }}>Saving order…</span>}
          <Link to="/admin/products/new" className="btn btn-primary">+ Add Product</Link>
        </div>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th style={{ width: 42 }} aria-label="Reorder"></th>
              <th>Product</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="empty-state">Loading…</td></tr>}
            {!loading && products.length === 0 && (
              <tr><td colSpan={7} className="empty-state">No products yet. Add your first product.</td></tr>
            )}
            {!loading && products.map((p) => (
              <tr
                key={p.id}
                ref={(el) => {
                  if (el) rowRefs.current.set(p.id, el);
                  else rowRefs.current.delete(p.id);
                }}
                className={draggingId === p.id ? 'product-row-dragging' : undefined}
              >
                <td style={{ width: 42, textAlign: 'center' }}>
                  <button
                    type="button"
                    className="drag-handle-btn"
                    disabled={!canReorder}
                    onPointerDown={(e) => startDrag(e, p.id)}
                    title={canReorder ? 'Drag up or down to reorder' : 'Clear search to reorder'}
                    aria-label={`Drag to reorder ${p.title}`}
                  >
                    <SixDotsIcon />
                  </button>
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
