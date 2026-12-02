import { Link, useLocation } from 'react-router-dom';

export default function OrderSuccess() {
  const { state } = useLocation();

  return (
    <div className="empty-state">
      <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
      <h2 style={{ marginBottom: 10 }}>Order Placed Successfully!</h2>
      {state?.orderNumber && <p>Your order number is <strong>{state.orderNumber}</strong></p>}
      <p>We'll email you updates about your order.</p>
      <Link to="/collections/all" className="btn btn-primary" style={{ marginTop: 16 }}>Continue Shopping</Link>
    </div>
  );
}
