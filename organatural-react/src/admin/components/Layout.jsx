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

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">Orga<span>Natural</span></div>
        <nav>
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              <span>{item.icon}</span> {item.label}
            </NavLink>
          ))}
        </nav>
        <Link to="/" className="store-link" target="_blank" rel="noreferrer">↗ View store</Link>
        <button className="logout-btn" onClick={handleLogout}>↩ Logout</button>
      </aside>

      <div className="main-content">
        <header className="topbar">
          <h1>Admin Panel</h1>
          <div className="user-chip">
            <div className="avatar">{admin?.name?.charAt(0) || 'A'}</div>
            <span>{admin?.name}</span>
          </div>
        </header>
        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
