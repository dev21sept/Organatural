import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { assetUrl } from '../api/client';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import StarRating from '../components/StarRating';
import ProductCard from '../components/ProductCard';
import FloatingProductVideo from '../components/FloatingProductVideo';
import DescriptionAccordion from '../components/DescriptionAccordion';
import { SantaStageOverlay } from '../components/FlyingSanta';
import { CircleCheckIcon, GiftDiscountBadge } from '../components/Icons';
import PhotoLightbox from '../components/PhotoLightbox';
import { SITE } from '../siteConfig';

const MAX_REVIEW_PHOTOS = 6;

function getReviewPhotos(review) {
  if (Array.isArray(review?.images) && review.images.length) return review.images;
  return review?.image ? [review.image] : [];
}
import { formatMoney, getVariants, priceOf } from '../utils/money';
import { startShiprocketCheckout } from '../utils/shiprocketCheckout';

function SantaBuyButton({ productId, inStock, onClick }) {
  const stageRef = useRef(null);
  const btnRef = useRef(null);
  const [flightPlan, setFlightPlan] = useState(null);
  const [cycleKey, setCycleKey] = useState(0);
  const [giftBounce, setGiftBounce] = useState(false);
  const [inView, setInView] = useState(true);

  const activeFlightPlan = inStock ? flightPlan : null;

  useEffect(() => {
    if (!inStock || !productId) return undefined;

    const computePlan = () => {
      const stage = stageRef.current;
      const btn = btnRef.current;
      if (!stage || !btn) return;
      const stageRect = stage.getBoundingClientRect();
      const btnRect = btn.getBoundingClientRect();
      if (stageRect.width <= 0 || btnRect.width <= 0) {
        setFlightPlan(null);
        return;
      }

      const ROW_DURATION_MS = 1650;
      const laneTop = Math.round(btnRect.top - stageRect.top - 30);
      const tx = Math.round(btnRect.left + btnRect.width / 2 - stageRect.left);
      const btnCenterY = btnRect.top + btnRect.height / 2 - stageRect.top;
      const progress = Math.min(0.85, Math.max(0.15, (tx + 59) / (stageRect.width + 115)));
      const throwAtMs = Math.round(progress * ROW_DURATION_MS);
      const dropStartTop = laneTop + 14;
      const dropY = Math.max(16, Math.round(btnCenterY - dropStartTop - 14));

      setFlightPlan({
        rows: [{ laneTop, direction: 'ltr', startMs: 0, durationMs: ROW_DURATION_MS }],
        drops: [{ id: productId, tx, dropStartTop, dropY, throwAtMs, openAtMs: throwAtMs + 280 }],
        totalFlightMs: ROW_DURATION_MS,
      });
    };

    const raf = requestAnimationFrame(computePlan);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(computePlan) : null;
    if (stageRef.current) ro?.observe(stageRef.current);
    window.addEventListener('resize', computePlan, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', computePlan);
    };
  }, [productId, inStock]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    io.observe(stage);
    return () => io.disconnect();
  }, [productId, inStock]);

  useEffect(() => {
    if (!activeFlightPlan || !inView) return undefined;

    let timers = [];
    const runCycle = () => {
      timers.forEach(clearTimeout);
      timers = [];
      setGiftBounce(false);
      setCycleKey((k) => k + 1);

      const drop = activeFlightPlan.drops[0];
      if (drop) {
        timers.push(setTimeout(() => setGiftBounce(true), drop.openAtMs));
        timers.push(setTimeout(() => setGiftBounce(false), drop.openAtMs + 650));
      }
      timers.push(setTimeout(runCycle, activeFlightPlan.totalFlightMs + 4200));
    };

    timers.push(setTimeout(runCycle, 80));
    return () => timers.forEach(clearTimeout);
  }, [activeFlightPlan, inView]);

  return (
    <div ref={stageRef} className="santa-buy-stage">
      <SantaStageOverlay flightPlan={activeFlightPlan} cycleKey={cycleKey} />
      <button
        ref={btnRef}
        type="button"
        className={`btn btn-primary btn-buy-now btn-block${giftBounce ? ' btn-buy-gift-hit' : ''}`}
        onClick={onClick}
      >
        Buy it now
      </button>
    </div>
  );
}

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
  const [reviewPhotos, setReviewPhotos] = useState([]);
  const [reviewEligibility, setReviewEligibility] = useState(null);
  const [reviewError, setReviewError] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const inlineBuyWrapRef = useRef(null);
  const [inlineBuyVisible, setInlineBuyVisible] = useState(false);

  useEffect(() => {
    setProduct(null);
    setNotFound(false);
    setActiveImage(0);
    setVariantIndex(0);
    setQuantity(1);
    setReviewPhotos((prev) => {
      prev.forEach((item) => URL.revokeObjectURL(item.preview));
      return [];
    });
    api.get(`/products/slug/${slug}`)
      .then((res) => {
        setInlineBuyVisible(false);
        setProduct(res.data);
      })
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

  useEffect(() => {
    if (!product?.id || !customer) {
      setReviewEligibility(null);
      return;
    }
    let cancelled = false;
    api.get(`/reviews/eligibility/${product.id}`)
      .then((res) => { if (!cancelled) setReviewEligibility(res.data); })
      .catch(() => { if (!cancelled) setReviewEligibility({ purchased: false, alreadyReviewed: false, canReview: false }); });
    return () => { cancelled = true; };
  }, [product?.id, customer]);

  const productId = product?.id;
  const inStock = Boolean(product && product.stock > 0);

  // Hide the bottom sticky Buy it now bar whenever the inline Buy it now button is on screen.
  useEffect(() => {
    const el = inlineBuyWrapRef.current;
    if (!el || !productId || !inStock || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => setInlineBuyVisible(entry.isIntersecting),
      { rootMargin: '-64px 0px -70px 0px', threshold: 0.35 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [productId, inStock]);

  if (notFound) {
    return (
      <div className="empty-state">
        <h2 style={{ marginBottom: 14 }}>Product not found</h2>
        <Link to="/collections/all" className="btn btn-primary">Continue shopping</Link>
      </div>
    );
  }
  if (!product) return <div className="empty-state">Loading product details…</div>;

  const images = product.images || [];
  const variants = getVariants(product);
  const variant = variants[variantIndex] || null;
  const { now, was } = priceOf(product, variant);
  const soldOut = product.stock <= 0;
  const discountPct = was && was > now ? Math.round(((was - now) / was) * 100) : 0;

  const handleReviewPhotoSelect = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    const remaining = MAX_REVIEW_PHOTOS - reviewPhotos.length;
    if (remaining <= 0) return;
    const next = files.slice(0, remaining).map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setReviewPhotos((prev) => [...prev, ...next]);
  };

  const removeReviewPhoto = (idx) => {
    setReviewPhotos((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewError('');
    setSubmittingReview(true);
    try {
      const fd = new FormData();
      fd.append('productId', product.id);
      fd.append('rating', reviewForm.rating);
      fd.append('comment', reviewForm.comment);
      reviewPhotos.forEach((item) => fd.append('images', item.file));

      await api.post('/reviews', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setReviewForm({ rating: 5, comment: '' });
      reviewPhotos.forEach((item) => URL.revokeObjectURL(item.preview));
      setReviewPhotos([]);
      setReviewEligibility({ purchased: true, alreadyReviewed: true, canReview: false });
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
      console.error('Shiprocket checkout unavailable, using our own checkout instead:', err);
      addItem(product, quantity, variant);
      navigate('/cart?checkout=1');
    }
  };

  const handleWishlist = () => {
    if (!customer) return navigate('/login');
    toggleWishlist(product.id).catch(() => {});
  };

  return (
    <div>
      <FloatingProductVideo src={product.video} />

      <section className="page-width product-detail">
        <div className="pd-gallery">
          <div className="main-image">
            {images[activeImage] && <img src={assetUrl(images[activeImage].url)} alt={product.title} />}
          </div>
          {images.length > 1 && (
            <div className="pd-thumbs">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  className={`thumb-btn ${idx === activeImage ? 'active' : ''}`}
                  onClick={() => setActiveImage(idx)}
                  aria-label={`Show image ${idx + 1}`}
                >
                  <img src={assetUrl(img.url)} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pd-info">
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
            {soldOut ? (
              <span className="badge badge-soldout">Sold out</span>
            ) : discountPct > 0 ? (
              <GiftDiscountBadge discountPct={discountPct} />
            ) : was ? (
              <span className="badge">Sale</span>
            ) : null}
          </div>

          <div className="pd-fssai" aria-label={`FSSAI License Number ${SITE.fssaiLicense}`}>
            <img src="/images/fssai-logo.png" alt="FSSAI" />
            <span>{SITE.fssaiLicense}</span>
          </div>

          <p className="pd-tax">Tax included. Free shipping.</p>

          {!soldOut && (
            <div className="pd-stock-pill">● In Stock — Freshly packed in small batches</div>
          )}

          <div className="pd-options-row">
            {variants.length > 0 && (
              <fieldset className="variant-picker">
                <legend>Pack Size</legend>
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
                <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
                <span>{quantity}</span>
                <button type="button" onClick={() => setQuantity((q) => q + 1)} aria-label="Increase quantity">+</button>
              </div>
            </div>
          </div>

          <div className="pd-buttons">
            <button type="button" className="btn btn-outline btn-block" onClick={handleAddToCart} disabled={soldOut}>
              {soldOut ? 'Sold out' : 'Add to cart'}
            </button>
            {!soldOut && (
              <div ref={inlineBuyWrapRef}>
                <SantaBuyButton productId={product.id} inStock={!soldOut} onClick={handleBuyNow} />
              </div>
            )}
          </div>

          {!soldOut && (
            <div
              className={`pd-buy-sticky${inlineBuyVisible ? ' pd-buy-sticky-hidden' : ''}`}
              aria-hidden={inlineBuyVisible}
            >
              <button
                type="button"
                className="btn btn-primary btn-buy-now btn-block"
                tabIndex={inlineBuyVisible ? -1 : 0}
                onClick={handleBuyNow}
              >
                Buy it now
              </button>
            </div>
          )}

          <button type="button" className="link-btn pd-wishlist-btn" onClick={handleWishlist} style={{ marginBottom: 14 }}>
            {isWishlisted(product.id) ? '♥ Saved to wishlist' : '♡ Add to wishlist'}
          </button>

          <div className="pd-mobile-highlights">
            <div><CircleCheckIcon /><span>Trusted by 20,000+ Customers</span></div>
            <div><CircleCheckIcon /><span>Free Shipping</span></div>
            <div><CircleCheckIcon /><span>No Added Sugar</span></div>
            <div><CircleCheckIcon /><span>Freshly Packed</span></div>
            <div className="pd-mobile-highlight-full">
              <CircleCheckIcon /><span>FLAT 10% OFF ON ALL PREPAID ORDERS</span>
            </div>
          </div>

          {product.description && (
            <DescriptionAccordion key={product.id} description={product.description} />
          )}
        </div>
      </section>

      <section className="page-width pd-reviews">
        <h2>Customer Reviews</h2>

        {!customer && (
          <p className="muted" style={{ marginBottom: 28 }}>
            <Link to="/login" className="text-link">Sign in</Link> to write a review (available for customers who ordered this product).
          </p>
        )}

        {customer && reviewEligibility?.alreadyReviewed && (
          <p className="muted" style={{ marginBottom: 28 }}>
            Thank you! You have already reviewed this product.
          </p>
        )}

        {customer && reviewEligibility && !reviewEligibility.purchased && !reviewEligibility.alreadyReviewed && (
          <p className="muted" style={{ marginBottom: 28 }}>
            Only customers who have ordered this product from our website can write a review.
          </p>
        )}

        {customer && reviewEligibility?.canReview && (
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
            <div className="form-row">
              <label>Add Photos (Optional, up to {MAX_REVIEW_PHOTOS})</label>
              <div className="review-photo-upload-grid">
                {reviewPhotos.map((item, idx) => (
                  <div className="review-photo-thumb" key={item.preview}>
                    <button
                      type="button"
                      className="review-photo-preview-btn"
                      onClick={() => setLightbox({ images: reviewPhotos.map((p) => p.preview), index: idx })}
                      aria-label={`Preview photo ${idx + 1}`}
                    >
                      <img src={item.preview} alt={`Upload preview ${idx + 1}`} />
                    </button>
                    <button
                      type="button"
                      className="review-photo-remove"
                      onClick={() => removeReviewPhoto(idx)}
                      aria-label="Remove photo"
                    >
                      ×
                    </button>
                  </div>
                ))}
                {reviewPhotos.length < MAX_REVIEW_PHOTOS && (
                  <label className="review-photo-add">
                    <span>+ Add Photo</span>
                    <input type="file" accept="image/*" multiple hidden onChange={handleReviewPhotoSelect} />
                  </label>
                )}
              </div>
            </div>
            {reviewError && <div className="error-text">{reviewError}</div>}
            <button type="submit" className="btn btn-primary" disabled={submittingReview}>
              {submittingReview ? 'Submitting…' : 'Submit Review'}
            </button>
          </form>
        )}

        {reviewData.reviews.length === 0 && <p className="muted">No reviews yet. Be the first to review this product!</p>}

        {reviewData.reviews.length > 0 && (
          <div className="pd-reviews-track">
            {reviewData.reviews.map((r) => {
              const photos = getReviewPhotos(r);
              return (
                <div key={r.id} className="testimonial-card">
                  <StarRating value={r.rating} size={15} />
                  {photos.length === 1 && (
                    <button
                      type="button"
                      className="pd-review-photo"
                      onClick={() => setLightbox({ images: photos, index: 0 })}
                      aria-label={`Open review photo by ${r.customerName}`}
                    >
                      <img src={assetUrl(photos[0])} alt={`Review by ${r.customerName}`} loading="lazy" decoding="async" />
                    </button>
                  )}
                  {photos.length > 1 && (
                    <div className="pd-review-photos-grid">
                      {photos.map((url, idx) => (
                        <button
                          key={url + idx}
                          type="button"
                          className="pd-review-photo-tile"
                          onClick={() => setLightbox({ images: photos, index: idx })}
                          aria-label={`Open review photo ${idx + 1} by ${r.customerName}`}
                        >
                          <img src={assetUrl(url)} alt={`Review ${idx + 1} by ${r.customerName}`} loading="lazy" decoding="async" />
                        </button>
                      ))}
                    </div>
                  )}
                  {r.comment && <p>“{r.comment}”</p>}
                  <div className="testimonial-author">
                    {r.customerName}
                    <span>{new Date(r.createdAt).toLocaleDateString('en-IN')}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <PhotoLightbox
        images={lightbox?.images || []}
        index={lightbox?.index || 0}
        onIndexChange={(idx) => setLightbox((prev) => (prev ? { ...prev, index: idx } : prev))}
        onClose={() => setLightbox(null)}
      />

      {related.length > 0 && (
        <section className="section section-alt">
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
