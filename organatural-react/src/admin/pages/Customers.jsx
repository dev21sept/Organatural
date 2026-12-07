import { useEffect, useState } from 'react';
import api from '../api/client';
import Pagination from '../components/Pagination';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/customers', { params: { search, page, limit } })
      .then((res) => {
        setCustomers(res.data.customers);
        setTotalPages(res.data.totalPages || 1);
        setTotal(res.data.total || 0);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, [search, page, limit]);

  const toggleStatus = async (c) => {
    const next = c.status === 'active' ? 'blocked' : 'active';
    await api.patch(`/customers/${c.id}/status`, { status: next });
    load();
  };

  return (
    <div>
      <div className="toolbar">
        <input
          className="search-input"
          placeholder="Search customers…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
      </div>

      <div className="card">
        <table>
          <thead>
            <tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="empty-state">Loading…</td></tr>}
            {!loading && customers.length === 0 && (
              <tr><td colSpan={6} className="empty-state">No customers yet</td></tr>
            )}
            {!loading && customers.map((c) => (
              <tr key={c.id}>
                <td>{c.firstName} {c.lastName}</td>
                <td>{c.email}</td>
                <td>{c.phone || '—'}</td>
                <td>{new Date(c.createdAt).toLocaleDateString('en-IN')}</td>
                <td><span className={`badge badge-${c.status}`}>{c.status}</span></td>
                <td>
                  <button className="btn btn-outline btn-sm" onClick={() => toggleStatus(c)}>
                    {c.status === 'active' ? 'Block' : 'Unblock'}
                  </button>
                </td>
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
    </div>
  );
}
