import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/client';
import ProductCard from '../components/ProductCard';

export default function SearchResults() {
  const [params] = useSearchParams();
  const q = params.get('q') || '';
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!q) {
      setProducts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    api
      .get('/products', { params: { search: q, status: 'active', limit: 50 } })
      .then((res) => setProducts(res.data.products || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [q]);

  return (
    <div className="section">
      <div className="section-heading">
        <h2>Search Results</h2>
        <p>{q ? `Showing results for "${q}"` : 'Type something to search'}</p>
      </div>

      {loading && <div className="empty-state">Searching…</div>}
      {!loading && q && products.length === 0 && <div className="empty-state">No products matched your search.</div>}
      {!loading && products.length > 0 && (
        <div className="product-grid">
          {products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
