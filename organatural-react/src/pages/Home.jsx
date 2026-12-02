import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import ProductCard from '../components/ProductCard';
import { SITE } from '../siteConfig';

const FEATURED_COUNT = 7;

export default function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/products', { params: { status: 'active', limit: FEATURED_COUNT } })
      .then((res) => setProducts(res.data.products))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <section className="image-banner">
        <img src="/images/banner-1.jpg" alt="OrgaNatural healthy snacks" />
      </section>
      <section className="image-banner">
        <img src="/images/banner-2.png" alt="OrgaNatural products" />
      </section>

      <section className="section">
        <div className="page-width">
          <div className="collection-heading">
            <h2 className="h1">Featured collection</h2>
          </div>

          {loading && <div className="empty-state">Loading products…</div>}
          {!loading && products.length === 0 && (
            <div className="empty-state">No products added yet. Add some from the admin panel.</div>
          )}
          {!loading && products.length > 0 && (
            <div className="product-grid">
              {products.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}

          <div className="center" style={{ marginTop: 40 }}>
            <Link to="/collections/featured-collection" className="btn btn-outline">View all</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="page-width image-with-text">
          <div className="iwt-media">
            <img src="/images/khajur-pak.jpg" alt="Homemade Khajur pak" loading="lazy" />
          </div>
          <div className="iwt-content">
            <h2 className="h1">Homemade Khajur pak 😋</h2>
            <p>
              Made with natural sweetness from Khajur (dates) and loaded with the goodness of premium-quality dry
              fruits like Kaju, Badam, Pista, Pumpkin Seeds, and Sunflower Seeds, Watermelon Seeds, this snack is a
              powerhouse of energy and nutrition.
            </p>
            <Link to="/products/date-bite-no-added-sugar" className="btn btn-primary">Buy Now</Link>
          </div>
        </div>
      </section>

      <section className="section video-section">
        <div className="page-width">
          <video
            src={SITE.videoUrl}
            poster={SITE.videoPoster}
            controls
            playsInline
            preload="none"
          />
        </div>
      </section>
    </div>
  );
}
