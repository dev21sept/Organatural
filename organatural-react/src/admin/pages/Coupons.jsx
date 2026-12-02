import { useEffect, useState } from 'react';
import api from '../api/client';

const EMPTY = { code: '', type: 'percentage', value: '', minOrderAmount: '', maxDiscount: '', usageLimit: '', expiresAt: '', status: 'active' };

export default function Coupons() {
  const [coupons, setCoupons] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = () => api.get('/coupons').then((res) => setCoupons(res.data));

  useEffect(() => { load(); }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/coupons', form);
      setShowModal(false);
      setForm(EMPTY);
      load();
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (c) => {
    await api.put(`/coupons/${c.id}`, { status: c.status === 'active' ? 'inactive' : 'active' });
    load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this coupon?')) return;
    await api.delete(`/coupons/${id}`);
    load();
  };

  return (
    <div>
      <div className="toolbar">
        <h2 style={{ margin: 0 }}>Coupons</h2>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Create Coupon</button>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr><th>Code</th><th>Discount</th><th>Min Order</th><th>Usage</th><th>Expires</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {coupons.length === 0 && <tr><td colSpan={7} className="empty-state">No coupons yet</td></tr>}
            {coupons.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.code}</strong></td>
                <td>{c.type === 'percentage' ? `${c.value}%` : `₹${c.value}`}{c.maxDiscount ? ` (max ₹${c.maxDiscount})` : ''}</td>
                <td>₹{c.minOrderAmount}</td>
                <td>{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</td>
                <td>{c.expiresAt ? new Date(c.expiresAt).toLocaleDateString('en-IN') : '—'}</td>
                <td><span className={`badge badge-${c.status === 'active' ? 'active' : 'draft'}`}>{c.status}</span></td>
                <td style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-outline btn-sm" onClick={() => toggleStatus(c)}>
                    {c.status === 'active' ? 'Disable' : 'Enable'}
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" style={{ width: 460 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>Create Coupon</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <label>Coupon Code</label>
                <input name="code" value={form.code} onChange={handleChange} required placeholder="e.g. WELCOME10" />
              </div>
              <div className="form-grid">
                <div className="form-row">
                  <label>Type</label>
                  <select name="type" value={form.type} onChange={handleChange}>
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>
                </div>
                <div className="form-row">
                  <label>Value</label>
                  <input type="number" name="value" value={form.value} onChange={handleChange} required />
                </div>
                <div className="form-row">
                  <label>Min Order Amount</label>
                  <input type="number" name="minOrderAmount" value={form.minOrderAmount} onChange={handleChange} />
                </div>
                <div className="form-row">
                  <label>Max Discount (₹)</label>
                  <input type="number" name="maxDiscount" value={form.maxDiscount} onChange={handleChange} placeholder="Optional" />
                </div>
                <div className="form-row">
                  <label>Usage Limit</label>
                  <input type="number" name="usageLimit" value={form.usageLimit} onChange={handleChange} placeholder="Optional" />
                </div>
                <div className="form-row">
                  <label>Expires On</label>
                  <input type="date" name="expiresAt" value={form.expiresAt} onChange={handleChange} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Create'}</button>
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
