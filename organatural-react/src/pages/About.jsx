import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  LeafIcon,
  ShieldIcon,
  SparkleIcon,
  TruckIcon,
  WhatsAppIcon,
} from '../components/Icons';
import { SITE } from '../siteConfig';

const PILLARS = [
  {
    icon: LeafIcon,
    title: '100% Natural Ingredients',
    desc: 'Only handpicked dates, almonds, cashews, pistachios, pumpkin & sunflower seeds, and pure ghee.',
  },
  {
    icon: ShieldIcon,
    title: 'Zero Added Sugar',
    desc: 'Every bite gets its rich sweetness naturally from dates — never refined sugar, glucose syrup, or artificial sweeteners.',
  },
  {
    icon: SparkleIcon,
    title: 'Crafted in Small Batches',
    desc: 'Freshly prepared and packed in our Indore facility with strict hygiene and quality control at every step.',
  },
  {
    icon: TruckIcon,
    title: 'Pan-India & Corporate Ready',
    desc: 'Delivered fresh to homes across India, Indore local marts, and custom-branded corporate gifting partners.',
  },
];

const INGREDIENTS = [
  { name: 'Khajur (Dates)', role: 'Natural sweetness, fiber & instant energy' },
  { name: 'Almonds & Cashews', role: 'Rich crunch, plant protein & healthy fats' },
  { name: 'Pistachios', role: 'Antioxidants & vibrant artisanal flavor' },
  { name: 'Pumpkin & Sunflower Seeds', role: 'Daily magnesium, zinc & micronutrients' },
  { name: 'Watermelon Seeds', role: 'Light roasted texture & protein boost' },
  { name: 'Pure Desi Ghee', role: 'Traditional warmth & wholesome binding' },
];

export default function About() {
  return (
    <div>
      {/* Editorial Hero */}
      <section className="section" style={{ paddingBottom: 24 }}>
        <div className="page-width">
          <div className="about-hero-card">
            <div className="about-hero-copy">
              <span className="journal-badge">
                <SparkleIcon width={14} height={14} />
                About OrgaNatural™ • Indore
              </span>
              <h1>Pure. Natural. Nutritious.</h1>
              <p>
                At OrgaNatural™, we believe healthy living starts with honest food. We craft
                nutrient-rich dry fruit and seed snacks like our signature Date Bite (Khajur Pak)
                so your family never has to choose between taste and nutrition.
              </p>
              <div className="journal-actions">
                <Link to="/collections/all" className="btn btn-primary">
                  Explore Snacks <ArrowRightIcon width={16} height={16} />
                </Link>
                <Link to="/blog/our-success-story" className="btn btn-outline">
                  Read Our Success Story
                </Link>
              </div>
            </div>

            <div className="about-hero-media">
              <img src="/images/khajur-pak.jpg" alt="OrgaNatural Homemade Khajur Pak" />
            </div>
          </div>
        </div>
      </section>

      {/* 4 Brand Promises */}
      <section className="section" style={{ paddingTop: 24 }}>
        <div className="page-width">
          <div className="section-heading">
            <span className="section-eyebrow">What We Stand For</span>
            <h2>Our Simple Focus</h2>
            <p>Strict quality control from sourcing raw nuts and dates to sealing every fresh pack.</p>
          </div>

          <div className="about-pillars-grid">
            {PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div className="about-pillar-card" key={item.title}>
                  <div className="trust-icon" style={{ marginBottom: 14 }}>
                    <Icon />
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Founder Journey Spotlight */}
      <section className="section section-alt">
        <div className="page-width">
          <div className="about-story-banner">
            <div>
              <span className="section-eyebrow">Our Roots</span>
              <h2 className="h1" style={{ fontSize: 'clamp(28px, 3.4vw, 38px)', marginBottom: 14 }}>
                Built by Two 21-Year-Old Brothers in Indore
              </h2>
              <p className="muted" style={{ fontSize: 15.5, marginBottom: 20 }}>
                Started in March 2025 with ₹30,000 and zero helpers, we spent our first year crafting
                and packing everything from our home kitchen. Today, OrgaNatural has its own office,
                a dedicated team, 25+ corporate gifting partners in Pithampur, and 100g mini packs
                across Indore local marts.
              </p>
              <Link to="/blog/our-success-story" className="btn btn-primary">
                Read the Full Journey <ArrowRightIcon width={16} height={16} />
              </Link>
            </div>

            <div className="about-mini-stats">
              <div>
                <strong>₹30K</strong>
                <span>Started With</span>
              </div>
              <div>
                <strong>200+</strong>
                <span>First Diwali Packs</span>
              </div>
              <div>
                <strong>25+</strong>
                <span>Corporate Partners</span>
              </div>
              <div>
                <strong>100%</strong>
                <span>Natural Promise</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Inside Every Bite */}
      <section className="section">
        <div className="page-width">
          <div className="section-heading">
            <span className="section-eyebrow">Clean Label</span>
            <h2>What Goes Inside Every Bite</h2>
            <p>Real kitchen ingredients you can recognize, pronounce, and trust for your family.</p>
          </div>

          <div className="about-ingredients-grid">
            {INGREDIENTS.map((ing) => (
              <div className="about-ingredient-card" key={ing.name}>
                <strong>{ing.name}</strong>
                <span>{ing.role}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Corporate Gifting & Contact */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="page-width">
          <div className="about-contact-card">
            <div>
              <span className="section-eyebrow" style={{ color: '#e9b98b' }}>Connect With Us</span>
              <h2>Bulk Orders, Corporate Gifting &amp; Store Enquiries</h2>
              <p>
                Looking for custom-branded corporate gift boxes, Indore mart partnerships, or have a
                question about our snacks? Reach out directly to our team.
              </p>
              <div className="about-contact-meta">
                <span><strong>WhatsApp:</strong> {SITE.whatsapp}</span>
                <span><strong>Email:</strong> {SITE.email}</span>
                <span><strong>Address:</strong> {SITE.address}</span>
              </div>
            </div>
            <div className="about-contact-actions">
              <a
                href={SITE.whatsappLink}
                target="_blank"
                rel="noreferrer"
                className="btn hero-btn-light"
              >
                <WhatsAppIcon width={18} height={18} />
                Chat on WhatsApp
              </a>
              <Link to="/collections/all" className="btn hero-btn-ghost">
                Shop Products
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
