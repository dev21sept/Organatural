import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { assetUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { formatMoney, getVariants, priceOf } from '../utils/money';
import { fetchProductReviewSummary, getCachedReviewSummary } from '../utils/reviewSummary';
import { GiftDiscountBadge, HeartIcon } from './Icons';
import StarRating from './StarRating';

export function ProductGridSkeleton({ count = 6, four = false }) {
  return (
    <div className={`product-grid ${four ? 'four' : ''}`}>
      {Array.from({ length: count }).map((_, idx) => (
        <div className="skeleton-card" key={idx}>
          <div className="skeleton-box" style={{ aspectRatio: '1', marginBottom: 14 }} />
          <div className="skeleton-box" style={{ height: 18, width: '78%', marginBottom: 8 }} />
          <div className="skeleton-box" style={{ height: 16, width: '42%', marginBottom: 14 }} />
          <div className="skeleton-box" style={{ height: 40, borderRadius: 999 }} />
        </div>
      ))}
    </div>
  );
}

export default function ProductCard({ product, giftPacked = false, giftJustOpened = false }) {
  const { addItem } = useCart();
  const { customer } = useAuth();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const navigate = useNavigate();

  const variants = useMemo(() => getVariants(product), [product]);
  const initialIndex = useMemo(() => {
    if (variants.length <= 1) return 0;
    let best = 0;
    variants.forEach((v, idx) => {
      if (priceOf(product, v).now < priceOf(product, variants[best]).now) best = idx;
    });
    return best;
  }, [product, variants]);

  const [selectedVariantIdx, setSelectedVariantIdx] = useState(initialIndex);
  const [justAdded, setJustAdded] = useState(false);
  const [reviewSummary, setReviewSummary] = useState(() => getCachedReviewSummary(product.id));

  useEffect(() => {
    let cancelled = false;
    fetchProductReviewSummary(product.id).then((data) => {
      if (!cancelled) setReviewSummary(data);
    });
    return () => {
      cancelled = true;
    };
  }, [product.id]);

  const [first, second] = product.images || [];
  const activeVariant = variants[selectedVariantIdx] || null;
  const { now, was } = priceOf(product, activeVariant);
  const soldOut = product.stock !== undefined && product.stock <= 0;
  const discountPct = was && was > now ? Math.round(((was - now) / was) * 100) : 0;
  const wishlisted = isWishlisted(product.id);
  const bestSeller = Boolean(product.isBestSeller ?? (product.slug === 'dryfruits-mix-no-preservatives'));

  const handleQuickAdd = (e) => {
    e.preventDefault();
    if (soldOut) return;
    addItem(product, 1, activeVariant);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  const handleWishlist = (e) => {
    e.preventDefault();
    if (!customer) {
      navigate('/login');
      return;
    }
    toggleWishlist(product.id).catch(() => {});
  };

  return (
    <article className="product-card" data-product-id={product.id}>
      <Link to={`/products/${product.slug}`} className="thumb">
        {first && <img src={assetUrl(first.url)} alt={product.title} loading="lazy" decoding="async" />}
        {second && <img className="thumb-hover" src={assetUrl(second.url)} alt="" loading="lazy" decoding="async" />}
        {soldOut ? (
          <span className="badge badge-soldout">Sold out</span>
        ) : discountPct > 0 ? (
          <GiftDiscountBadge discountPct={discountPct} packed={giftPacked} justOpened={giftJustOpened} />
        ) : was ? (
          <span className="badge">Sale</span>
        ) : null}
      </Link>

      <button
        type="button"
        className={`card-wishlist-btn ${wishlisted ? 'active' : ''}`}
        onClick={handleWishlist}
        aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
      >
        <HeartIcon width={17} height={17} filled={wishlisted} />
      </button>

      <div className="card-info">
        {bestSeller && (
          <span className="badge-best-seller">★ Best Seller</span>
        )}
        <Link to={`/products/${product.slug}`}>
          <h3>{product.title}</h3>
        </Link>

        {reviewSummary?.count > 0 && (
          <div className="card-rating">
            <StarRating value={Number(reviewSummary.average)} size={13} />
            <span>
              {reviewSummary.average} ({reviewSummary.count} review{reviewSummary.count > 1 ? 's' : ''})
            </span>
          </div>
        )}

        {variants.length > 1 && (
          <div className="card-variants" role="group" aria-label="Pack sizes">
            {variants.map((v, idx) => (
              <button
                type="button"
                key={v.name}
                className={`card-variant-pill ${idx === selectedVariantIdx ? 'active' : ''}`}
                onClick={() => setSelectedVariantIdx(idx)}
              >
                {v.name}
              </button>
            ))}
          </div>
        )}

        <div className="price-row">
          {was && <span className="was">{formatMoney(was)}</span>}
          <span className={`now ${was ? 'sale' : ''}`}>{formatMoney(now)}</span>
        </div>

        <button
          type="button"
          className={`btn ${justAdded ? 'btn-primary' : 'btn-outline'} card-quick-add`}
          onClick={handleQuickAdd}
          disabled={soldOut}
        >
          {soldOut ? 'Sold Out' : justAdded ? 'Added ✓' : 'Add to Cart'}
        </button>
      </div>
    </article>
  );
}
