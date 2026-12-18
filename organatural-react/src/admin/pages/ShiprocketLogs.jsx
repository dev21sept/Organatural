import { useEffect, useState } from 'react';
import api from '../api/client';

// Debug "payment went through but order never showed up" reports: lists the last 30 times
// Shiprocket actually hit our webhook URL, and whether we accepted (signature verified,
// status SUCCESS) or ignored/rejected it, without needing server/file-manager access.
export default function ShiprocketLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  const load = () => {
    setLoading(true);
    api.get('/shiprocket/webhook-logs').then((res) => setLogs(res.data.logs)).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openLog = async (file) => {
    const res = await api.get(`/shiprocket/webhook-logs/${file}`);
    setSelected(res.data);
  };

  return (
    <div>
      <div className="toolbar">
        <h2 style={{ margin: 0 }}>Shiprocket Webhook Logs</h2>
        <button type="button" className="btn btn-outline btn-sm" onClick={load}>Refresh</button>
      </div>
      <p style={{ color: '#666', marginTop: -6 }}>
        Last 30 times Shiprocket called our webhook URL. If a real paid order never shows up
        here at all, Shiprocket isn't calling us — check the webhook URL/config in their
        dashboard. If it shows here as "rejected", our signature check is failing.
      </p>

      <div className="card">
        <table>
          <thead>
            <tr><th>File (time)</th><th>Verified?</th><th>Status</th><th>Order ID</th><th>Payment Status</th><th></th></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="empty-state">Loading…</td></tr>}
            {!loading && logs.length === 0 && (
              <tr><td colSpan={6} className="empty-state">No webhook hits logged yet — Shiprocket has never called this URL.</td></tr>
            )}
            {!loading && logs.map((l) => (
              <tr key={l.file}>
                <td>{l.file}</td>
                <td>{l.verified ? <span className="badge badge-paid">Yes</span> : <span className="badge badge-cancelled">Rejected</span>}</td>
                <td>{l.status || '—'}</td>
                <td>{l.order_id || '—'}</td>
                <td>{l.payment_status || '—'}</td>
                <td><button className="btn btn-outline btn-sm" onClick={() => openLog(l.file)}>View</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 700 }}>
            <h3>Webhook payload</h3>
            <pre style={{ maxHeight: 500, overflow: 'auto', background: '#f7f7f7', padding: 12, fontSize: 12 }}>
              {JSON.stringify(selected, null, 2)}
            </pre>
            <button className="btn btn-outline" onClick={() => setSelected(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
