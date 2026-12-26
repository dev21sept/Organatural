import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';

export default function Wishlist() {
  const { customer, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!customer) {
      navigate('/login');
      return;
    }
    api.get('/wishlist/my')
      .then((res) => setItems(res.data))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [customer, authLoading]);

  if (authLoading || loading) return <div className="empty-state">Loading…</div>;

  return (
    <div className="section">
      <div className="section-heading">
        <h2>My Wishlist</h2>
        <p>Products you've saved for later</p>
      </div>

      {items.length === 0 ? (
        <div className="empty-state">
          Your wishlist is empty. <Link to="/collections/all" className="text-link">Browse products</Link>
        </div>
      ) : (
        <div className="product-grid">
          {items.map((item) => item.Product && <ProductCard key={item.id} product={item.Product} />)}
        </div>
      )}
    </div>
  );
}
