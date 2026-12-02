import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import api from '../api/client';
import ProductCard from '../components/ProductCard';
import { cardPrice } from '../utils/money';

const TITLES = {
  'featured-collection': 'Featured collection',
  all: 'Products',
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

  useEffect(() => {
    setLoading(true);
    api
      .get('/products', { params: { status: 'active', category: category || undefined, limit: 100 } })
      .then((res) => setProducts(res.data.products))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [category]);

  const sorted = useMemo(() => {
    const fn = SORTS[sort].fn;
    return fn ? [...products].sort(fn) : products;
  }, [products, sort]);

  const title = TITLES[handle] || 'Products';

  return (
    <div className="section">
      <div className="page-width">
        <h1 className="collection-title">{title}</h1>

        <div className="facets">
          <div className="facet-group">
            {categories.length > 1 && (
              <label>
                <span>Filter:</span>
                <select value={category} onChange={(e) => setParam('category', e.target.value)}>
                  <option value="">All</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
            )}
          </div>
          <div className="facet-group">
            <label>
              <span>Sort by:</span>
              <select value={sort} onChange={(e) => setParam('sort', e.target.value === 'featured' ? '' : e.target.value)}>
                {Object.entries(SORTS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
              </select>
            </label>
            <span className="muted">{sorted.length} product{sorted.length === 1 ? '' : 's'}</span>
          </div>
        </div>

        {loading && <div className="empty-state">Loading…</div>}
        {!loading && sorted.length === 0 && <div className="empty-state">No products found.</div>}
        {!loading && sorted.length > 0 && (
          <div className="product-grid">
            {sorted.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
    </div>
  );
}
