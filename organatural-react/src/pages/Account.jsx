import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

function formatMoney(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export default function Account() {
  const { customer, logout, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!customer) {
      navigate('/login');
      return;
    }
    api.get('/orders/my').then((res) => setOrders(res.data)).finally(() => setLoading(false));
  }, [customer, authLoading]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (authLoading || !customer) return <div className="empty-state">Loading…</div>;

  return (
    <div className="account-layout">
      <nav className="account-nav">
        <a className="active">My Orders</a>
        <Link to="/wishlist">My Wishlist</Link>
        <Link to="/account/addresses">My Addresses</Link>
        <button onClick={handleLogout}>Logout</button>
      </nav>

      <div>
        <h2 style={{ marginBottom: 6 }}>Hi, {customer.firstName}</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>{customer.email}</p>

        <h3 style={{ marginBottom: 14 }}>Order History</h3>
        {loading && <div className="empty-state">Loading orders…</div>}
        {!loading && orders.length === 0 && <div className="empty-state">You haven't placed any orders yet.</div>}
        {!loading && orders.map((o) => (
          <div className="order-row" key={o.id}>
            <div className="row-top">
              <strong>{o.orderNumber}</strong>
              <span className="status-pill">{o.status}</span>
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>
              {new Date(o.createdAt).toLocaleDateString('en-IN')} · {o.items?.length || 0} item(s)
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
              <span style={{ fontWeight: 700 }}>{formatMoney(o.totalAmount)}</span>
              <button
                className="btn btn-outline btn-sm"
                onClick={async () => {
                  const res = await api.get(`/orders/${o.id}/invoice`, { responseType: 'blob' });
                  const url = window.URL.createObjectURL(new Blob([res.data]));
                  const link = document.createElement('a');
                  link.href = url;
                  link.setAttribute('download', `invoice-${o.orderNumber}.pdf`);
                  document.body.appendChild(link);
                  link.click();
                  link.remove();
                }}
              >
                Download Invoice
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
