import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import api, { assetUrl } from '../api/client';
import { SITE } from '../siteConfig';
import { cardPrice, formatMoney } from '../utils/money';
import SnowCap from './SnowCap';
import {
  AccountIcon,
  CartIcon,
  CloseIcon,
  HeartIcon,
  InstagramIcon,
  MenuIcon,
  SearchIcon,
  YoutubeIcon,
} from './Icons';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/collections/all', label: 'Shop' },
  { to: '/blog', label: 'Journey' },
  { to: '/pages/about-us', label: 'About Us' },
];

export default function Header() {
  const { totalItems, openDrawer } = useCart();
  const { customer, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const inputRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const timer = setTimeout(() => {
      api.get('/products', { params: { search: query, status: 'active', limit: 5 } })
        .then((res) => setResults(res.data.products))
        .catch(() => setResults([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchOpen(false);
    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  const accountPath = localStorage.getItem('admin_token')
    ? '/admin'
    : customer
      ? '/account'
      : '/login';

  const announcementItems = SITE.announcements || [SITE.announcement];

  return (
    <>
      <div className="announcement-bar">
        <div className="announcement-inner">
          <div className="announcement-social">
            <a href={SITE.social.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><InstagramIcon /></a>
            <a href={SITE.social.youtube} target="_blank" rel="noreferrer" aria-label="YouTube"><YoutubeIcon /></a>
          </div>
          <div className="announcement-marquee" aria-label="Store announcements">
            <div className="announcement-track">
              {[0, 1].map((dup) => (
                <div className="announcement-group" key={dup} aria-hidden={dup === 1}>
                  {announcementItems.map((text, idx) => (
                    <span className="announcement-item" key={`${dup}-${idx}`}>{text}</span>
                  ))}
                  {announcementItems.map((text, idx) => (
                    <span className="announcement-item" key={`${dup}-b-${idx}`}>{text}</span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <header className="site-header">
        <div className="header-inner">
          <div className="header-left">
            <button className="icon-btn mobile-only" onClick={() => setMenuOpen((v) => !v)} aria-label="Menu">
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
            <nav className="header-menu desktop-only" aria-label="Primary navigation">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} end={n.end}>{n.label}</NavLink>
              ))}
            </nav>
          </div>

          <Link to="/" className="header-logo" aria-label="OrgaNatural home">
            <img src="/images/logo.png" alt="OrgaNatural" />
          </Link>

          <div className="header-right">
            <button className="icon-btn" onClick={() => setSearchOpen((v) => !v)} aria-label="Search">
              <SearchIcon />
            </button>
            <Link to="/wishlist" className="icon-btn desktop-only" aria-label="Wishlist">
              <HeartIcon />
            </Link>
            <Link to={accountPath} className="icon-btn" aria-label="Account">
              <AccountIcon />
            </Link>
            <button type="button" className="icon-btn" onClick={openDrawer} aria-label="Cart">
              <CartIcon />
              {totalItems > 0 && <span className="cart-count">{totalItems}</span>}
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="search-modal">
            <form onSubmit={handleSearchSubmit} className="search-modal-form">
              <input
                ref={inputRef}
                placeholder="Search Date Bites, dry fruits, seeds…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button type="submit" className="icon-btn" aria-label="Search"><SearchIcon /></button>
              <button type="button" className="icon-btn" onClick={() => setSearchOpen(false)} aria-label="Close search"><CloseIcon /></button>
            </form>
            {results.length > 0 && (
              <div className="search-results">
                {results.map((p) => {
                  const { now } = cardPrice(p);
                  return (
                    <Link key={p.id} to={`/products/${p.slug}`} className="search-result">
                      <div className="thumb">{p.images?.[0] && <img src={assetUrl(p.images[0].url)} alt="" />}</div>
                      <div className="search-result-meta">
                        <span>{p.title}</span>
                        <span>{formatMoney(now)}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}
        <SnowCap className="snow-cap-header" />
      </header>

      {menuOpen && (
        <>
          <div className="mobile-drawer-backdrop" onClick={() => setMenuOpen(false)} />
          <div className="mobile-drawer" role="dialog" aria-label="Mobile menu">
            <div className="mobile-drawer-head">
              <img
                src="/images/logo.png"
                alt="OrgaNatural"
                style={{ height: 34, width: 'auto', background: 'var(--primary)', padding: '3px 10px', borderRadius: 8 }}
              />
              <button className="icon-btn" onClick={() => setMenuOpen(false)} aria-label="Close menu">
                <CloseIcon />
              </button>
            </div>
            <nav className="mobile-drawer-links">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} end={n.end}>{n.label}</NavLink>
              ))}
              <NavLink to="/wishlist">My Wishlist</NavLink>
              <NavLink to={accountPath}>{customer ? 'My Account' : 'Sign In'}</NavLink>
              {customer && (
                <button type="button" className="mobile-drawer-logout" onClick={handleLogout}>
                  Logout
                </button>
              )}
            </nav>
            <div className="mobile-drawer-foot">
              <a href={SITE.whatsappLink} target="_blank" rel="noreferrer" className="btn btn-primary btn-block btn-sm">
                WhatsApp Order Help
              </a>
              <div className="mobile-drawer-socials">
                <a href={SITE.social.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><InstagramIcon /></a>
                <a href={SITE.social.youtube} target="_blank" rel="noreferrer" aria-label="YouTube"><YoutubeIcon /></a>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
