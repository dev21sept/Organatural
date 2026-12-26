import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: '📊', end: true },
  { to: '/admin/orders', label: 'Orders', icon: '🧾' },
  { to: '/admin/products', label: 'Products', icon: '🛍️' },
  { to: '/admin/categories', label: 'Categories', icon: '🗂️' },
  { to: '/admin/customers', label: 'Customers', icon: '👥' },
  { to: '/admin/blog', label: 'Blog', icon: '📝' },
  { to: '/admin/reviews', label: 'Reviews', icon: '⭐' },
  { to: '/admin/coupons', label: 'Coupons', icon: '🏷️' },
  { to: '/admin/shiprocket-logs', label: 'Shiprocket Logs', icon: '🛰️' },
];

export default function Layout() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} aria-hidden="true" />}

      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="sidebar-head">
          <div className="brand">Orga<span>Natural</span></div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            ✕
          </button>
        </div>
        <nav>
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              <span>{item.icon}</span> {item.label}
            </NavLink>
          ))}
        </nav>
        <Link to="/" className="store-link" target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}>
          ↗ View store
        </Link>
        <button className="logout-btn" onClick={handleLogout}>↩ Logout</button>
      </aside>

      <div className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-toggle-btn"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
            >
              ☰
            </button>
            <h1>Admin Panel</h1>
          </div>
          <div className="user-chip">
            <div className="avatar">{admin?.name?.charAt(0) || 'A'}</div>
            <span className="user-name">{admin?.name}</span>
          </div>
        </header>
        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
