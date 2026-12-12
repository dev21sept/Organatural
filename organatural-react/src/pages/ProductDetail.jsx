import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { assetUrl } from '../api/client';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import StarRating from '../components/StarRating';
import ProductCard from '../components/ProductCard';
import FloatingProductVideo from '../components/FloatingProductVideo';
import { formatMoney, getVariants, priceOf } from '../utils/money';
import { startShiprocketCheckout } from '../utils/shiprocketCheckout';
import { isVideoUrl } from '../utils/media';

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [related, setRelated] = useState([]);
  const [activeImage, setActiveImage] = useState(0);
  const [variantIndex, setVariantIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const { addItem } = useCart();
  const { customer } = useAuth();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [reviewData, setReviewData] = useState({ reviews: [], average: null, count: 0 });
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [reviewError, setReviewError] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setProduct(null);
    setNotFound(false);
    setActiveImage(0);
    setVariantIndex(0);
    setQuantity(1);
    api.get(`/products/slug/${slug}`)
      .then((res) => setProduct(res.data))
      .catch(() => setNotFound(true));
  }, [slug]);

  const loadReviews = (productId) => {
    api.get(`/reviews/product/${productId}`).then((res) => setReviewData(res.data)).catch(() => {});
  };

  useEffect(() => {
    if (!product) return;
    loadReviews(product.id);
    api.get('/products', { params: { status: 'active', limit: 5 } })
      .then((res) => setRelated(res.data.products.filter((p) => p.id !== product.id).slice(0, 4)))
      .catch(() => setRelated([]));
  }, [product?.id]);

  if (notFound) {
    return (
      <div className="empty-state">
        <h2 style={{ marginBottom: 14 }}>Product not found</h2>
        <Link to="/collections/all" className="btn btn-primary">Continue shopping</Link>
      </div>
    );
  }
  if (!product) return <div className="empty-state">Loading…</div>;

  const images = product.images || [];
  const variants = getVariants(product);
  const variant = variants[variantIndex] || null;
  const { now, was } = priceOf(product, variant);
  const soldOut = product.stock <= 0;

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewError('');
    setSubmittingReview(true);
    try {
      await api.post('/reviews', { productId: product.id, rating: reviewForm.rating, comment: reviewForm.comment });
      setReviewForm({ rating: 5, comment: '' });
      loadReviews(product.id);
    } catch (err) {
      setReviewError(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleAddToCart = () => addItem(product, quantity, variant);

  const handleBuyNow = async (event) => {
    try {
      await startShiprocketCheckout({
        event,
        items: [{ productId: product.id, variant: variant?.name || null, quantity }],
        fallbackUrl: `${window.location.origin}/cart`,
      });
    } catch (err) {
      // Shiprocket script not loaded / checkout-token API failed — fall back to our own checkout
      // rather than leaving the shopper stuck.
      console.error('Shiprocket checkout unavailable, using our own checkout instead:', err);
      addItem(product, quantity, variant);
      navigate('/cart?checkout=1');
    }
  };

  const handleWishlist = () => {
    if (!customer) return navigate('/login');
    toggleWishlist(product.id);
  };

  return (
    <div>
      <FloatingProductVideo src={product.video} />
      <section className="page-width product-detail">
        <div className="pd-gallery">
          <div className="main-image">
            {images[activeImage] && (
              isVideoUrl(images[activeImage].url)
                ? <video src={assetUrl(images[activeImage].url)} controls playsInline />
                : <img src={assetUrl(images[activeImage].url)} alt={product.title} />
            )}
          </div>
          {images.length > 1 && (
            <div className="pd-thumbs">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  className={`thumb-btn ${idx === activeImage ? 'active' : ''}`}
                  onClick={() => setActiveImage(idx)}
                  aria-label={`Show media ${idx + 1}`}
                >
                  {isVideoUrl(img.url)
                    ? <video src={assetUrl(img.url)} muted playsInline />
                    : <img src={assetUrl(img.url)} alt="" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pd-info">
          <p className="pd-vendor">OrgaNatural</p>
          <h1>{product.title}</h1>

          {reviewData.count > 0 && (
            <div className="pd-rating">
              <StarRating value={Number(reviewData.average)} />
              <span>{reviewData.average} ({reviewData.count} review{reviewData.count > 1 ? 's' : ''})</span>
            </div>
          )}

          <div className="pd-price">
            {was && <span className="was">{formatMoney(was)}</span>}
            <span className="now">{formatMoney(now)}</span>
            {soldOut ? <span className="badge badge-soldout">Sold out</span> : was && <span className="badge">Sale</span>}
          </div>
          <p className="pd-tax">Tax included. Shipping calculated at checkout.</p>

          {variants.length > 0 && (
            <fieldset className="variant-picker">
              <legend>Size</legend>
              <div className="variant-pills">
                {variants.map((v, idx) => (
                  <button
                    type="button"
                    key={v.name}
                    className={`pill ${idx === variantIndex ? 'active' : ''}`}
                    onClick={() => setVariantIndex(idx)}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="pd-qty">
            <label>Quantity</label>
            <div className="qty-control">
              <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
              <span>{quantity}</span>
              <button onClick={() => setQuantity((q) => q + 1)} aria-label="Increase quantity">+</button>
            </div>
          </div>

          <div className="pd-buttons">
            <button className="btn btn-outline btn-block" onClick={handleAddToCart} disabled={soldOut}>
              {soldOut ? 'Sold out' : 'Add to cart'}
            </button>
            {!soldOut && (
              <button className="btn btn-primary btn-buy-now btn-block" onClick={handleBuyNow}>Buy it now</button>
            )}
          </div>

          <button className="link-btn" onClick={handleWishlist} style={{ marginBottom: 20 }}>
            {isWishlisted(product.id) ? '♥ Saved to wishlist' : '♡ Add to wishlist'}
          </button>

          {product.description && <div className="pd-desc">{product.description}</div>}
        </div>
      </section>

      <section className="page-width pd-reviews">
        <h2>Customer Reviews</h2>

        {customer ? (
          <form onSubmit={handleSubmitReview} className="review-form">
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: 13.5, fontWeight: 600, marginBottom: 6 }}>Your Rating</label>
              <StarRating value={reviewForm.rating} onChange={(v) => setReviewForm({ ...reviewForm, rating: v })} size={22} />
            </div>
            <div className="form-row">
              <label>Your Review</label>
              <textarea
                rows={3}
                required
                value={reviewForm.comment}
                onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                placeholder="Share your experience with this product…"
              />
            </div>
            {reviewError && <div className="error-text">{reviewError}</div>}
            <button type="submit" className="btn btn-primary" disabled={submittingReview}>
              {submittingReview ? 'Submitting…' : 'Submit Review'}
            </button>
          </form>
        ) : (
          <p className="muted" style={{ marginBottom: 28 }}>
            <Link to="/login" className="text-link">Sign in</Link> to write a review.
          </p>
        )}

        {reviewData.reviews.length === 0 && <p className="muted">No reviews yet. Be the first to review this product!</p>}

        {reviewData.reviews.map((r) => (
          <div key={r.id} className="review-item">
            <div className="review-head">
              <strong>{r.customerName}</strong>
              <span className="muted">{new Date(r.createdAt).toLocaleDateString('en-IN')}</span>
            </div>
            <StarRating value={r.rating} />
            {r.comment && <p>{r.comment}</p>}
          </div>
        ))}
      </section>

      {related.length > 0 && (
        <section className="section">
          <div className="page-width">
            <h2 className="related-heading">You may also like</h2>
            <div className="product-grid four">
              {related.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
