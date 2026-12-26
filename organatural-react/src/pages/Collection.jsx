import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import api from '../api/client';
import ProductCard, { ProductGridSkeleton } from '../components/ProductCard';
import { cardPrice } from '../utils/money';

const TITLES = {
  'featured-collection': 'Featured Collection',
  all: 'All Products',
};

const SORTS = {
  featured: { label: 'Featured', fn: null },
  'price-asc': { label: 'Price, low to high', fn: (a, b) => cardPrice(a).now - cardPrice(b).now },
  'price-desc': { label: 'Price, high to low', fn: (a, b) => cardPrice(b).now - cardPrice(a).now },
  'title-asc': { label: 'Alphabetically, A-Z', fn: (a, b) => a.title.localeCompare(b.title) },
  'title-desc': { label: 'Alphabetically, Z-A', fn: (a, b) => b.title.localeCompare(a.title) },
};

export default function Collection() {
  const { handle = 'all' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const category = searchParams.get('category') || '';
  const sort = SORTS[searchParams.get('sort')] ? searchParams.get('sort') : 'featured';

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    setSearchParams(next);
  };

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data)).catch(() => setCategories([]));
  }, []);

  const loadProducts = () => {
    setLoading(true);
    setFetchError(false);
    api
      .get('/products', { params: { status: 'active', category: category || undefined, limit: 100 } })
      .then((res) => setProducts(res.data.products || []))
      .catch(() => {
        setProducts([]);
        setFetchError(true);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProducts();
  }, [category]);

  const sorted = useMemo(() => {
    const fn = SORTS[sort].fn;
    return fn ? [...products].sort(fn) : products;
  }, [products, sort]);

  const activeCategoryName = categories.find((c) => String(c.id) === String(category))?.name;
  const title = activeCategoryName || TITLES[handle] || 'Products';

  return (
    <div className="section">
      <div className="page-width">
        <span className="section-eyebrow">OrgaNatural Store</span>
        <h1 className="collection-title">{title}</h1>

        {categories.length > 0 && (
          <div className="filter-pills" role="tablist" aria-label="Filter by category">
            <button
              type="button"
              className={`filter-pill ${!category ? 'active' : ''}`}
              onClick={() => setParam('category', '')}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                type="button"
                key={c.id}
                className={`filter-pill ${String(category) === String(c.id) ? 'active' : ''}`}
                onClick={() => setParam('category', String(c.id))}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}

        <div className="facets">
          <div className="facet-group">
            <span className="muted">
              {loading ? 'Loading products…' : `${sorted.length} product${sorted.length === 1 ? '' : 's'}`}
            </span>
          </div>
          <div className="facet-group">
            <label>
              <span>Sort by:</span>
              <select value={sort} onChange={(e) => setParam('sort', e.target.value === 'featured' ? '' : e.target.value)}>
                {Object.entries(SORTS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
              </select>
            </label>
          </div>
        </div>

        {loading && <ProductGridSkeleton count={6} />}

        {!loading && fetchError && (
          <div className="error-card">
            <h3 style={{ fontSize: 22, marginBottom: 8 }}>Unable to load products</h3>
            <p className="muted" style={{ marginBottom: 18 }}>
              Backend API se connection nahi ho paya. Server start hone par dubara try karein.
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={loadProducts}>Retry</button>
          </div>
        )}

        {!loading && !fetchError && sorted.length === 0 && (
          <div className="empty-state">No products found in this selection.</div>
        )}

        {!loading && !fetchError && sorted.length > 0 && (
          <div className="product-grid">
            {sorted.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
    </div>
  );
}
