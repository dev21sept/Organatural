import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import api, { assetUrl } from '../api/client';
import { SITE } from '../siteConfig';
import { formatMoney } from '../utils/money';
import { AccountIcon, CartIcon, CheckIcon, CloseIcon, InstagramIcon, MenuIcon, SearchIcon, YoutubeIcon } from './Icons';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/collections/featured-collection', label: 'Products' },
  { to: '/pages/about-us', label: 'About us' },
];

export default function Header() {
  const { totalItems, lastAdded, dismissLastAdded } = useCart();
  const { customer } = useAuth();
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

  useEffect(() => {
    if (!lastAdded) return;
    const timer = setTimeout(dismissLastAdded, 6000);
    return () => clearTimeout(timer);
  }, [lastAdded]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchOpen(false);
    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  return (
    <>
      <div className="announcement-bar">
        <div className="announcement-inner">
          <div className="announcement-social">
            <a href={SITE.social.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><InstagramIcon /></a>
            <a href={SITE.social.youtube} target="_blank" rel="noreferrer" aria-label="YouTube"><YoutubeIcon /></a>
          </div>
          <div className="announcement-marquee">
            <div className="announcement-marquee-track">
              <span>{SITE.announcement}</span>
              <span>{SITE.announcement}</span>
            </div>
          </div>
          <div />
        </div>
      </div>

      <header className="site-header">
        <div className="header-top">
          <div className="header-left">
            <button className="icon-btn mobile-only" onClick={() => setMenuOpen((v) => !v)} aria-label="Menu">
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
            <button className="icon-btn" onClick={() => setSearchOpen(true)} aria-label="Search"><SearchIcon /></button>
          </div>

          <Link to="/" className="header-logo" aria-label="OrgaNatural home">
            <img src="/images/logo.png" alt="OrgaNatural" />
          </Link>

          <div className="header-right">
            <Link
              to={localStorage.getItem('admin_token') ? '/admin' : customer ? '/account' : '/login'}
              className="icon-btn"
              aria-label="Account"
            >
              <AccountIcon />
            </Link>
            <Link to="/cart" className="icon-btn" aria-label="Cart">
              <CartIcon />
              {totalItems > 0 && <span className="cart-count">{totalItems}</span>}
            </Link>
          </div>
        </div>

        <nav className={`header-menu ${menuOpen ? 'open' : ''}`}>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}>{n.label}</NavLink>
          ))}
        </nav>

        {searchOpen && (
          <div className="search-modal">
            <form onSubmit={handleSearchSubmit} className="search-modal-form">
              <input
                ref={inputRef}
                placeholder="Search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button type="submit" className="icon-btn" aria-label="Search"><SearchIcon /></button>
              <button type="button" className="icon-btn" onClick={() => setSearchOpen(false)} aria-label="Close search"><CloseIcon /></button>
            </form>
            {results.length > 0 && (
              <div className="search-results">
                {results.map((p) => (
                  <Link key={p.id} to={`/products/${p.slug}`} className="search-result">
                    <div className="thumb">{p.images?.[0] && <img src={assetUrl(p.images[0].url)} alt="" />}</div>
                    <span>{p.title}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {lastAdded && (
          <div className="cart-notification" role="status">
            <div className="cart-notification-head">
              <span><CheckIcon width={16} height={16} /> Item added to your cart</span>
              <button className="icon-btn" onClick={dismissLastAdded} aria-label="Close"><CloseIcon width={16} height={16} /></button>
            </div>
            <div className="cart-notification-product">
              <div className="thumb">{lastAdded.image && <img src={assetUrl(lastAdded.image)} alt="" />}</div>
              <div>
                <div className="title">{lastAdded.title}</div>
                {lastAdded.variant && <div className="muted">Size: {lastAdded.variant}</div>}
                <div className="muted">{formatMoney(lastAdded.price)}</div>
              </div>
            </div>
            <Link to="/cart" className="btn btn-outline btn-block" onClick={dismissLastAdded}>View cart ({totalItems})</Link>
            <Link to="/cart?checkout=1" className="btn btn-primary btn-block" onClick={dismissLastAdded}>Check out</Link>
            <button className="link-btn" onClick={dismissLastAdded}>Continue shopping</button>
          </div>
        )}
      </header>
    </>
  );
}
