import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const EMPTY = { fullName: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', isDefault: false };

export default function Addresses() {
  const { customer, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = () => {
    api.get('/customers/me').then((res) => setAddresses(res.data.addresses || [])).finally(() => setLoading(false));
  };

  useEffect(() => {
    if (authLoading) return;
    if (!customer) {
      navigate('/login');
      return;
    }
    load();
  }, [customer, authLoading]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/customers/me/addresses', form);
      setForm(EMPTY);
      setShowForm(false);
      load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this address?')) return;
    await api.delete(`/customers/me/addresses/${id}`);
    load();
  };

  if (authLoading || loading) return <div className="empty-state">Loading…</div>;

  return (
    <div className="account-layout">
      <nav className="account-nav">
        <Link to="/account">My Orders</Link>
        <Link to="/wishlist">My Wishlist</Link>
        <a className="active">My Addresses</a>
      </nav>

      <div>
        <div className="toolbar">
          <h2 style={{ margin: 0 }}>Saved Addresses</h2>
          <button className="btn btn-primary btn-sm" onClick={() => setShowForm((v) => !v)}>
            {showForm ? 'Cancel' : '+ Add Address'}
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="card" style={{ padding: 20, marginBottom: 24 }}>
            <div className="form-grid-2">
              <div className="form-row">
                <label>Full Name</label>
                <input name="fullName" value={form.fullName} onChange={handleChange} required />
              </div>
              <div className="form-row">
                <label>Phone</label>
                <input name="phone" value={form.phone} onChange={handleChange} required />
              </div>
            </div>
            <div className="form-row">
              <label>Address Line 1</label>
              <input name="line1" value={form.line1} onChange={handleChange} required />
            </div>
            <div className="form-row">
              <label>Address Line 2 (optional)</label>
              <input name="line2" value={form.line2} onChange={handleChange} />
            </div>
            <div className="form-grid-2">
              <div className="form-row">
                <label>City</label>
                <input name="city" value={form.city} onChange={handleChange} required />
              </div>
              <div className="form-row">
                <label>State</label>
                <input name="state" value={form.state} onChange={handleChange} required />
              </div>
            </div>
            <div className="form-row">
              <label>Pincode</label>
              <input name="pincode" value={form.pincode} onChange={handleChange} required />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, fontSize: 14 }}>
              <input type="checkbox" name="isDefault" checked={form.isDefault} onChange={handleChange} />
              Set as default address
            </label>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save Address'}</button>
          </form>
        )}

        {addresses.length === 0 && !showForm && (
          <div className="empty-state">No saved addresses yet.</div>
        )}

        {addresses.map((a) => (
          <div className="order-row" key={a.id}>
            <div className="row-top">
              <strong>{a.fullName}</strong>
              {a.isDefault && <span className="status-pill">Default</span>}
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>
              {a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} - {a.pincode}
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>{a.phone}</div>
            <button className="remove" style={{ marginTop: 8 }} onClick={() => handleDelete(a.id)}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}
