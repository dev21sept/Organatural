import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="empty-state" style={{ padding: '110px 20px' }}>
      <div style={{ fontSize: 56, fontWeight: 700, color: 'var(--accent)' }}>404</div>
      <h2 style={{ margin: '10px 0' }}>Page Not Found</h2>
      <p>The page you're looking for doesn't exist or has been moved.</p>
      <Link to="/" className="btn btn-primary" style={{ marginTop: 18 }}>Back to Home</Link>
    </div>
  );
}
