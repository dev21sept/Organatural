import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import ProductCard, { ProductGridSkeleton } from '../components/ProductCard';
import SnowCap, { SnowHeading } from '../components/SnowCap';
import FlyingSanta, { SantaStageOverlay } from '../components/FlyingSanta';
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  LeafIcon,
  ShieldIcon,
  SparkleIcon,
  TruckIcon,
  WhatsAppIcon,
} from '../components/Icons';
import { SITE } from '../siteConfig';

const FEATURED_COUNT = 100;

const LIFESTYLE_OCCASIONS = [
  {
    tag: 'Morning Fuel',
    title: 'Pre-Workout & Active Mornings',
    desc: 'Instant natural carbs from dates paired with almond & seed protein — zero crash.',
  },
  {
    tag: '4 PM Craving',
    title: 'Evening Chai Companion',
    desc: 'Swap fried biscuits and namkeen for crunchy roasted dry fruit & seed bites.',
  },
  {
    tag: 'Family Friendly',
    title: 'Kids’ Tiffin & Study Snack',
    desc: 'Sweetness kids love with iron, fiber & healthy fats parents actually trust.',
  },
  {
    tag: 'Post-Meal Sweet',
    title: 'Guilt-Free Mithai Alternative',
    desc: 'Satisfy dessert cravings after dinner without refined white sugar or syrups.',
  },
];

const COMPARISON_ROWS = [
  { label: 'Sweetener Source', good: '100% Natural Khajur (Dates)', bad: 'Refined White Sugar / Glucose Syrup' },
  { label: 'Preservatives & Colours', good: 'Zero Preservatives or Artificial Colours', bad: 'Artificial Flavours & Shelf Stabilizers' },
  { label: 'Dry Fruit & Seed Density', good: 'Loaded with Kaju, Badam, Pista & 3 Seeds', bad: 'Heavy Sugar Fillers, Minimal Nuts' },
  { label: 'Energy & Digestion', good: 'Sustained Natural Energy + Dietary Fiber', bad: 'Quick Sugar Spike & Crash' },
];

const TESTIMONIALS = [
  {
    quote: 'Finally a sweet snack I can give my parents without worrying about refined sugar. The crunch from almonds and seeds is super fresh!',
    name: 'Ananya Sharma',
    city: 'Pune • Verified Buyer',
  },
  {
    quote: 'My pre-workout and evening chai companion. You can genuinely taste the quality of the dates and dry fruits — not overly sticky.',
    name: 'Rohan Verma',
    city: 'Bengaluru • Verified Buyer',
  },
  {
    quote: 'Ordered the 800g pack with prepaid discount and received it nicely packed in 4 days. Worth every rupee for homemade purity.',
    name: 'Meera Patel',
    city: 'Indore • Verified Buyer',
  },
];

const FAQS = [
  {
    q: 'Is there any added sugar or jaggery in Date Bites (Khajur Pak)?',
    a: 'No! All sweetness comes 100% naturally from premium dates (Khajur). We add zero refined sugar, zero artificial sweeteners, and zero preservatives.',
  },
  {
    q: 'How fresh are the products and what is the shelf life?',
    a: 'Every order is freshly prepared and packed in small batches after order confirmation. Store in an airtight container in a cool, dry place and enjoy fresh for up to 45–60 days.',
  },
  {
    q: 'How do I get the Flat 10% OFF Prepaid Discount?',
    a: 'Simply choose Online Payment (UPI / Cards / NetBanking) at checkout — an extra 10% prepaid discount is applied automatically on your cart subtotal.',
  },
];

function HeroCopy() {
  return (
    <div className="hero-copy">
      <div className="hero-eyebrow">
        <SparkleIcon width={15} height={15} />
        Homemade • Small Batch • No Added Sugar
      </div>
      <h1>
        Pure Dates, Nuts &amp; Seeds. <span>Nothing Artificial.</span>
      </h1>
      <p>
        Handcrafted Khajur Pak (Date Bites), roasted dry fruit mixes and nutrient-dense seed
        snacks made fresh in Indore for guilt-free everyday energy.
      </p>
      <div className="hero-actions">
        <Link to="/collections/all" className="btn hero-btn-light">
          Shop Bestsellers <ArrowRightIcon width={16} height={16} />
        </Link>
        <Link to="/blog" className="btn hero-btn-ghost">
          Our Story
        </Link>
      </div>
      <div className="hero-stats">
        <div>
          <strong>Natural</strong>
          <span>Pure Ingredients</span>
        </div>
        <div>
          <strong>0g</strong>
          <span>Added Refined Sugar</span>
        </div>
        <div>
          <strong>10% OFF</strong>
          <span>On Prepaid Orders</span>
        </div>
      </div>
    </div>
  );
}

function FeaturedSection({ products, loading, fetchError, onRetry, className = '' }) {
  const stageRef = useRef(null);
  const gridRef = useRef(null);
  const triggeredAnchorIdsRef = useRef(new Set());
  const timersRef = useRef([]);
  const [rowPlans, setRowPlans] = useState([]);
  const [triggeredRows, setTriggeredRows] = useState([]);
  const [openedIds, setOpenedIds] = useState(() => new Set());
  const [justOpenedId, setJustOpenedId] = useState(null);

  useEffect(() => () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }, []);

  // Measure every product row & each card's % OFF gift badge so Santa visits rows as you scroll.
  useEffect(() => {
    const computePlan = () => {
      const stage = stageRef.current;
      const grid = gridRef.current;
      if (!stage || !grid) return;
      const stageRect = stage.getBoundingClientRect();
      if (stageRect.width <= 0) {
        setRowPlans([]);
        return;
      }

      const cards = Array.from(grid.querySelectorAll('.product-card'));
      if (!cards.length) {
        setRowPlans([]);
        return;
      }

      const rowBuckets = [];
      for (const card of cards) {
        const cardRect = card.getBoundingClientRect();
        const badge = card.querySelector('.badge-gift, .badge');
        const targetRect = badge ? badge.getBoundingClientRect() : null;
        const id = Number(card.dataset.productId);
        const item = {
          id,
          cardTop: cardRect.top - stageRect.top,
          tx: targetRect ? targetRect.left + targetRect.width / 2 - stageRect.left : cardRect.left + 40 - stageRect.left,
          badgeCenterY: targetRect ? targetRect.top + targetRect.height / 2 - stageRect.top : cardRect.top + 28 - stageRect.top,
        };
        const existing = rowBuckets.find((b) => Math.abs(b.top - item.cardTop) < 36);
        if (existing) existing.items.push(item);
        else rowBuckets.push({ top: item.cardTop, items: [item] });
      }

      const ROW_DURATION_MS = 3500;
      const w = stageRect.width;

      const plans = rowBuckets.map((bucket, rowIdx) => {
        const direction = rowIdx % 2 === 0 ? 'rtl' : 'ltr';
        const isRtl = direction === 'rtl';
        const laneTop = Math.round(bucket.top - 26);

        const sorted = [...bucket.items].sort((a, b) => (isRtl ? b.tx - a.tx : a.tx - b.tx));
        const drops = sorted.map((cardItem) => {
          const progress = isRtl
            ? Math.min(0.92, Math.max(0.08, (w + 59 - cardItem.tx) / (w + 115)))
            : Math.min(0.92, Math.max(0.08, (cardItem.tx + 59) / (w + 115)));
          const throwAtMs = Math.round(progress * ROW_DURATION_MS);
          const dropStartTop = laneTop + 14;
          const dropY = Math.max(16, Math.round(cardItem.badgeCenterY - dropStartTop - 14));
          return {
            id: cardItem.id,
            tx: Math.round(cardItem.tx),
            dropStartTop,
            dropY,
            throwAtMs,
            openAtMs: throwAtMs + 280,
          };
        });

        return {
          rowIdx,
          anchorCardId: bucket.items[0].id,
          laneTop,
          direction,
          durationMs: ROW_DURATION_MS,
          drops,
        };
      });

      setRowPlans(plans);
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
  }, [products, loading]);

  // Trigger each row's Santa flight + gift drops only when that row scrolls into view.
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || !rowPlans.length || typeof IntersectionObserver === 'undefined') return undefined;

    const byAnchorId = new Map(rowPlans.map((r) => [String(r.anchorCardId), r]));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const anchorId = entry.target.dataset.productId;
          const plan = byAnchorId.get(anchorId);
          if (!plan || triggeredAnchorIdsRef.current.has(plan.anchorCardId)) return;

          triggeredAnchorIdsRef.current.add(plan.anchorCardId);
          const runKey = `${plan.rowIdx}-${plan.anchorCardId}`;

          setTriggeredRows((prev) => [
            ...prev,
            {
              row: {
                key: `row-${runKey}`,
                laneTop: plan.laneTop,
                direction: plan.direction,
                startMs: 0,
                durationMs: plan.durationMs,
              },
              drops: plan.drops.map((d) => ({
                ...d,
                renderKey: `drop-${runKey}-${d.id}`,
              })),
            },
          ]);

          plan.drops.forEach((drop) => {
            const t = setTimeout(() => {
              setOpenedIds((prev) => {
                if (prev.has(drop.id)) return prev;
                const next = new Set(prev);
                next.add(drop.id);
                return next;
              });
              setJustOpenedId(drop.id);
            }, drop.openAtMs);
            timersRef.current.push(t);
          });
        });
      },
      { threshold: 0.25 }
    );

    rowPlans.forEach((plan) => {
      const el = grid.querySelector(`.product-card[data-product-id="${plan.anchorCardId}"]`);
      if (el) io.observe(el);
    });

    return () => io.disconnect();
  }, [rowPlans]);

  const activeFlightPlan = triggeredRows.length
    ? {
        rows: triggeredRows.map((r) => r.row),
        drops: triggeredRows.flatMap((r) => r.drops),
      }
    : null;

  return (
    <section className={`section ${className}`}>
      <div className="page-width">
        <div className="section-head-row" style={{ marginBottom: 26 }}>
          <div>
            <SnowHeading className="h1">Featured Collection</SnowHeading>
          </div>
          <Link to="/collections/featured-collection" className="btn btn-outline btn-sm">
            View all <ArrowRightIcon width={15} height={15} />
          </Link>
        </div>

        {loading && <ProductGridSkeleton count={6} />}

        {!loading && fetchError && (
          <div className="error-card">
            <h3 style={{ fontSize: 20, marginBottom: 8 }}>Products could not load</h3>
            <p className="muted" style={{ marginBottom: 16 }}>
              Backend server abhi reachable nahi hai. API start hone ke baad dubara try karein.
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={onRetry}>
              Retry
            </button>
          </div>
        )}

        {!loading && !fetchError && products.length === 0 && (
          <div className="empty-state">No products added yet. Add some from the admin panel.</div>
        )}

        {!loading && !fetchError && products.length > 0 && (
          <div ref={stageRef} className="santa-grid-stage">
            <SantaStageOverlay flightPlan={activeFlightPlan} cycleKey={activeFlightPlan ? 1 : 0} />
            <div ref={gridRef} className="product-grid">
              {products.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  giftPacked={!openedIds.has(p.id)}
                  giftJustOpened={justOpenedId === p.id}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 749px)').matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 749px)');
    const onChange = (e) => setIsMobile(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const loadStore = () => {
    setLoading(true);
    setFetchError(false);
    api.get('/products', { params: { status: 'active', limit: FEATURED_COUNT } })
      .then((prodRes) => {
        setProducts(prodRes.data.products || []);
      })
      .catch(() => {
        setProducts([]);
        setFetchError(true);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStore();
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="hero-section">
        <div className="hero-grid">
          {!isMobile && <HeroCopy />}

          <div className="hero-media">
            <div className="snow-card-wrap">
              <FlyingSanta direction="ltr" />
              {isMobile && <SnowCap className="snow-cap-card" />}
              <Link to="/collections/all" className="hero-main-img">
                <img src="/images/banner-1.jpg" alt="OrgaNatural Smart Snacking Dry Fruits Mix" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile: Featured Collection sits right under the Smart Snacking banner */}
      {isMobile && (
        <>
          <FeaturedSection
            products={products}
            loading={loading}
            fetchError={fetchError}
            onRetry={loadStore}
          />

          <div className="snow-card-wrap">
            <SnowCap className="snow-cap-footer" />
            <section className="hero-section">
              <div className="hero-grid" style={{ paddingTop: 28, paddingBottom: 32 }}>
                <HeroCopy />
              </div>
            </section>
          </div>
        </>
      )}

      {/* Purity & Trust Strip */}
      <section className="trust-strip" aria-label="Brand promises">
        <div className="trust-grid">
          <div className="trust-item">
            <div className="trust-icon"><LeafIcon /></div>
            <div>
              <strong>Natural</strong>
              <span>Pure dates, nuts &amp; seeds</span>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-icon"><ShieldIcon /></div>
            <div>
              <strong>No Added Sugar</strong>
              <span>Zero preservatives or syrups</span>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-icon"><SparkleIcon /></div>
            <div>
              <strong>Freshly Packed</strong>
              <span>Made in small batches</span>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-icon"><TruckIcon /></div>
            <div>
              <strong>Free Delivery</strong>
              <span>Extra 10% OFF Prepaid</span>
            </div>
          </div>
        </div>
      </section>

      {/* Marketplace Presence Bar */}
      <section className="market-strip" aria-label="Also available on">
        <div className="page-width market-strip-inner">
          <span className="market-label">Trusted Across India On</span>
          <div className="market-pills">
            <span>Amazon</span>
            <span>Flipkart</span>
            <span>Meesho</span>
            <span>Indore Local Marts</span>
          </div>
        </div>
      </section>

      {/* Desktop Featured Collection */}
      {!isMobile && (
        <FeaturedSection
          products={products}
          loading={loading}
          fetchError={fetchError}
          onRetry={loadStore}
        />
      )}

      {/* Corporate & Festive Gifting Spotlight (Date Bite Box) */}
      <section className="section section-alt">
        <div className="page-width">
          <div className="snow-card-wrap">
            <SnowCap className="snow-cap-card" />
            <div className="image-with-text">
              <div className="iwt-media">
                <img src="/images/khajur-pak.jpg" alt="OrgaNatural Custom-Branded Date Bite Gift Boxes" loading="lazy" />
              </div>
              <div className="iwt-content">
                <span className="section-eyebrow">Corporate &amp; Festive Gifting</span>
                <SnowHeading className="h1" style={{ fontSize: 'clamp(26px, 3.2vw, 36px)', marginBottom: 12 }}>
                  Custom-Branded Date Bite Gift Boxes
                </SnowHeading>
                <p>
                  Trusted by 25+ companies across All India for Diwali and corporate
                  gifting — with your company branding on pure, no-added-sugar Date Bite boxes.
                </p>
                <div style={{ marginBottom: 20 }}>
                  <a href={SITE.whatsappLink} target="_blank" rel="noreferrer" className="btn btn-primary btn-block">
                    <WhatsAppIcon width={18} height={18} />
                    Enquire for Bulk Gifting
                  </a>
                </div>
                <div className="gifting-highlights gifting-highlights-compact">
                  <div><strong>400g</strong><span>Gift Packs</span></div>
                  <div><strong>Custom Logo</strong><span>Company Branding</span></div>
                  <div><strong>25+ Companies</strong><span>Trusted All India</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ways to Enjoy Daily */}
      <section className="section">
        <div className="page-width">
          <div className="section-heading">
            <span className="section-eyebrow">Everyday Nutrition</span>
            <SnowHeading>Ways to Enjoy OrgaNatural</SnowHeading>
            <p>Crafted to replace refined-sugar snacks across your entire day.</p>
          </div>
          <div className="lifestyle-grid">
            {LIFESTYLE_OCCASIONS.map((item) => (
              <div className="lifestyle-card" key={item.title}>
                <span className="lifestyle-tag">{item.tag}</span>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* OrgaNatural vs Regular Sweets Comparison */}
      <section className="section section-alt">
        <div className="page-width">
          <div className="section-heading">
            <span className="section-eyebrow">Clean Label Difference</span>
            <SnowHeading>Why Families Switch to OrgaNatural</SnowHeading>
            <p>Real dates &amp; whole dry fruits vs. typical sugar-loaded market sweets.</p>
          </div>

          <div className="compare-track">
            {COMPARISON_ROWS.map((row) => (
              <div className="compare-slide-card" key={row.label}>
                <span className="lifestyle-tag">{row.label}</span>
                <div className="compare-slide-row good">
                  <small>OrgaNatural Bites</small>
                  <div>
                    <CheckIcon width={16} height={16} />
                    <span>{row.good}</span>
                  </div>
                </div>
                <div className="compare-slide-row bad">
                  <small>Regular Sugar Sweets</small>
                  <div>
                    <CloseIcon width={15} height={15} />
                    <span>{row.bad}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Video Showcase */}
      <section className="section video-section">
        <div className="page-width">
          <div className="snow-card-wrap">
            <SnowCap className="snow-cap-card" />
            <div className="video-card">
            <div>
              <span className="section-eyebrow" style={{ color: '#e9b98b' }}>Inside Our Kitchen</span>
              <h2>Made with Honesty, Not Shortcuts</h2>
              <p>
                Watch how every batch of OrgaNatural Date Bites is slow-prepared with handpicked nuts,
                roasted seeds, and zero refined sugar.
              </p>
              <Link to="/pages/about-us" className="btn hero-btn-light">
                Read Our Promise
              </Link>
            </div>
            <video
              src={SITE.videoUrl}
              poster={SITE.videoPoster}
              controls
              playsInline
              preload="none"
            />
            </div>
          </div>
        </div>
      </section>

      {/* Customer Love */}
      <section className="section section-alt">
        <div className="page-width">
          <div className="section-heading">
            <span className="section-eyebrow">Community Love</span>
            <SnowHeading>Trusted by Healthy Families</SnowHeading>
            <p>Real feedback from customers switching from sugary sweets to pure dry fruit bites.</p>
          </div>
          <div className="testimonials-grid">
            {TESTIMONIALS.map((t) => (
              <div className="testimonial-card" key={t.name}>
                <div className="testimonial-stars" aria-label="5 out of 5 stars">★★★★★</div>
                <p>“{t.quote}”</p>
                <div className="testimonial-author">
                  {t.name}
                  <span>{t.city}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="section">
        <div className="page-width">
          <div className="section-heading">
            <span className="section-eyebrow">Have Questions?</span>
            <SnowHeading>Frequently Asked Questions</SnowHeading>
          </div>
          <div className="faq-list">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div className={`faq-item ${isOpen ? 'open' : ''}`} key={item.q}>
                  <button
                    type="button"
                    className="faq-trigger"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                  >
                    <span>{item.q}</span>
                    <ChevronDownIcon width={18} height={18} />
                  </button>
                  {isOpen && <div className="faq-body">{item.a}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
