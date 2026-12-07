import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: '📊' },
  { to: '/orders', label: 'Orders', icon: '🧾' },
  { to: '/products', label: 'Products', icon: '🛍️' },
  { to: '/categories', label: 'Categories', icon: '🗂️' },
  { to: '/customers', label: 'Customers', icon: '👥' },
  { to: '/blog', label: 'Blog', icon: '📝' },
  { to: '/reviews', label: 'Reviews', icon: '⭐' },
  { to: '/coupons', label: 'Coupons', icon: '🏷️' },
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
        <div className="brand">Organa<span>tural</span></div>
        <nav>
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              <span>{item.icon}</span> {item.label}
            </NavLink>
          ))}
        </nav>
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
