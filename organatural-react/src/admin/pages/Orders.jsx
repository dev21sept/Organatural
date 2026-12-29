import { useEffect, useState } from 'react';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';

const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

function formatMoney(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

function formatOrderDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN');
}

function formatOrderTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  const load = () => {
    setLoading(true);
    api
      .get('/orders', { params: { search, status, page, limit } })
      .then((res) => {
        setOrders(res.data.orders);
        setTotalPages(res.data.totalPages || 1);
        setTotal(res.data.total || 0);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, [search, status, page, limit]);

  const updateStatus = async (order, newStatus) => {
    await api.patch(`/orders/${order.id}/status`, { status: newStatus });
    load();
    if (selected?.id === order.id) setSelected({ ...selected, status: newStatus });
  };

  return (
    <div>
      <div className="toolbar">
        <input
          className="search-input"
          placeholder="Search by order #, name or email…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
        <select className="search-input" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Order #</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Shipping</th><th>Date &amp; Time</th><th></th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={9} className="empty-state">Loading…</td></tr>}
            {!loading && orders.length === 0 && (
              <tr><td colSpan={9} className="empty-state">No orders found</td></tr>
            )}
            {!loading && orders.map((o) => (
              <tr key={o.id}>
                <td><strong>{o.orderNumber}</strong></td>
                <td>{o.customerName}<br /><span style={{ color: '#888', fontSize: 12 }}>{o.customerEmail}</span></td>
                <td>{o.items?.length || 0}</td>
                <td>{formatMoney(o.totalAmount)}</td>
                <td><span className={`badge badge-${o.paymentStatus === 'paid' ? 'paid' : 'pending'}`}>{o.paymentStatus}</span></td>
                <td>
                  <select
                    value={o.status}
                    onChange={(e) => updateStatus(o, e.target.value)}
                    style={{ border: '1px solid var(--border)', borderRadius: 6, padding: '4px 6px', fontSize: 13 }}
                  >
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
                <td>
                  {o.shipmozoStatus === 'assigned' && (
                    <span className="badge badge-paid" title={o.shipmozoAwbNumber}>{o.shipmozoCourier || 'Assigned'}</span>
                  )}
                  {o.shipmozoStatus === 'pushed' && <span className="badge badge-pending">Pushed</span>}
                  {o.shipmozoStatus === 'failed' && (
                    <span className="badge badge-cancelled" title={o.shipmozoError}>Failed</span>
                  )}
                  {(!o.shipmozoStatus || o.shipmozoStatus === 'not_pushed') && <span style={{ color: '#aaa' }}>—</span>}
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <div>{formatOrderDate(o.createdAt)}</div>
                  <div style={{ color: '#777', fontSize: 12 }}>{formatOrderTime(o.createdAt)}</div>
                </td>
                <td><button className="btn btn-outline btn-sm" onClick={() => setSelected(o)}>View</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        limit={limit}
        onLimitChange={(l) => { setLimit(l); setPage(1); }}
        total={total}
      />

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" style={{ width: 480 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0, marginBottom: 6 }}>{selected.orderNumber}</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <StatusBadge status={selected.status} />
              <span style={{ color: '#777', fontSize: 13 }}>
                {formatOrderDate(selected.createdAt)} · {formatOrderTime(selected.createdAt)}
              </span>
            </div>
            <div style={{ margin: '14px 0', fontSize: 14 }}>
              <div><strong>{selected.customerName}</strong></div>
              <div style={{ color: '#777' }}>{selected.customerEmail} · {selected.customerPhone}</div>
              <div style={{ marginTop: 8, color: '#555' }}>{selected.shippingAddress}</div>
              {selected.shipmozoStatus && selected.shipmozoStatus !== 'not_pushed' && (
                <div style={{ marginTop: 8 }}>
                  <strong>Shipmozo: </strong>
                  {selected.shipmozoStatus === 'assigned' && `${selected.shipmozoCourier} · AWB ${selected.shipmozoAwbNumber}`}
                  {selected.shipmozoStatus === 'pushed' && 'Pushed, courier not yet assigned'}
                  {selected.shipmozoStatus === 'failed' && (
                    <span style={{ color: 'var(--danger)' }}>Failed — {selected.shipmozoError}</span>
                  )}
                </div>
              )}
            </div>
            <table>
              <tbody>
                {selected.items?.map((item) => (
                  <tr key={item.id}>
                    <td>{item.title}</td>
                    <td>x{item.quantity}</td>
                    <td>{formatMoney(item.price * item.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, fontWeight: 700 }}>
              <span>Total</span><span>{formatMoney(selected.totalAmount)}</span>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
              <button
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={async () => {
                  const res = await api.get(`/orders/${selected.id}/invoice`, { responseType: 'blob' });
                  const url = window.URL.createObjectURL(new Blob([res.data]));
                  const link = document.createElement('a');
                  link.href = url;
                  link.setAttribute('download', `invoice-${selected.orderNumber}.pdf`);
                  document.body.appendChild(link);
                  link.click();
                  link.remove();
                }}
              >
                Download Invoice
              </button>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setSelected(null)}>Close</button>
            </div>
            {['failed', 'not_pushed', undefined, null].includes(selected.shipmozoStatus) && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ width: '100%', marginTop: 10 }}
                onClick={async () => {
                  const res = await api.post(`/orders/${selected.id}/push-shipmozo`);
                  setSelected(res.data);
                  load();
                }}
              >
                {selected.shipmozoStatus === 'failed' ? 'Retry Shipmozo push' : 'Push to Shipmozo'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
