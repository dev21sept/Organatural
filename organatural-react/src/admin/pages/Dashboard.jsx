import { useEffect, useState } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, Legend, BarChart, Bar,
} from 'recharts';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';

const STATUS_COLORS = {
  pending: '#d9892e',
  confirmed: '#2f6f9e',
  processing: '#6b4fa0',
  shipped: '#2a5f8f',
  delivered: '#2f8f4e',
  cancelled: '#c0392b',
};

function formatMoney(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/summary').then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="empty-state">Loading dashboard…</div>;
  if (!data) return <div className="empty-state">Could not load dashboard data.</div>;

  const salesChartData = data.salesLast7Days.map((d) => ({
    date: formatDate(d.date),
    total: Number(d.total),
    orders: Number(d.orders),
  }));

  const statusChartData = Object.entries(data.statusCounts)
    .filter(([, count]) => count > 0)
    .map(([status, count]) => ({ name: status, value: count }));

  return (
    <div>
      <div className="stat-grid">
        <div className="stat-card">
          <div className="icon icon-green">💰</div>
          <div className="label">Today's Sales</div>
          <div className="value">{formatMoney(data.todaySales)}</div>
        </div>
        <div className="stat-card">
          <div className="icon icon-blue">🧾</div>
          <div className="label">Total Orders</div>
          <div className="value">{data.totalOrders}</div>
        </div>
        <div className="stat-card">
          <div className="icon icon-gold">🛍️</div>
          <div className="label">Total Products</div>
          <div className="value">{data.totalProducts}</div>
        </div>
        <div className="stat-card">
          <div className="icon icon-purple">👥</div>
          <div className="label">Total Customers</div>
          <div className="value">{data.totalCustomers}</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card card-pad">
          <h3 className="section-title">Sales — Last 7 Days</h3>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={salesChartData}>
              <defs>
                <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#323841" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#323841" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e3e4e6" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => formatMoney(v)} />
              <Area type="monotone" dataKey="total" stroke="#323841" fill="url(#colorSales)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card card-pad">
          <h3 className="section-title">Orders by Status</h3>
          {statusChartData.length === 0 ? (
            <div className="empty-state">No orders yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={statusChartData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                  {statusChartData.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#999'} />
                  ))}
                </Pie>
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 18 }}>
        <div className="card card-pad">
          <h3 className="section-title">Recent Orders</h3>
          <table>
            <thead>
              <tr><th>Order #</th><th>Customer</th><th>Amount</th><th>Status</th></tr>
            </thead>
            <tbody>
              {data.recentOrders.length === 0 && (
                <tr><td colSpan={4} className="empty-state">No orders yet</td></tr>
              )}
              {data.recentOrders.map((o) => (
                <tr key={o.id}>
                  <td>{o.orderNumber}</td>
                  <td>{o.customerName}</td>
                  <td>{formatMoney(o.totalAmount)}</td>
                  <td><StatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card card-pad">
          <h3 className="section-title">Top Selling Products</h3>
          {data.topProducts.length === 0 ? (
            <div className="empty-state">No sales yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.topProducts} layout="vertical" margin={{ left: 10 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="title" width={110} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="unitsSold" fill="#b7aca2" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
