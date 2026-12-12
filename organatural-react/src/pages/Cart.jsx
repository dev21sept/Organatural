import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { assetUrl } from '../api/client';
import api from '../api/client';
import { formatMoney } from '../utils/money';
import { SITE } from '../siteConfig';
import { startShiprocketCheckout } from '../utils/shiprocketCheckout';

export default function Cart() {
  const { items, updateQuantity, removeItem, subtotal, clearCart } = useCart();
  const { customer } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [showCheckout, setShowCheckout] = useState(searchParams.get('checkout') === '1');
  const [form, setForm] = useState({
    customerName: customer ? `${customer.firstName} ${customer.lastName || ''}`.trim() : '',
    customerEmail: customer?.email || '',
    customerPhone: '',
    line1: '', city: '', state: '', pincode: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const shippingFee = subtotal > 999 || subtotal === 0 ? 0 : 60;
  const discountAmount = appliedCoupon?.discount || 0;
  // Must match PREPAID_DISCOUNT_RATE in backend orderController.
  const prepaidDiscount = paymentMethod === 'online' ? Math.round(subtotal * SITE.prepaidDiscountRate) : 0;
  const total = subtotal + shippingFee - discountAmount - prepaidDiscount;

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponError('');
    setApplyingCoupon(true);
    try {
      const res = await api.post('/coupons/validate', { code: couponCode, subtotal });
      setAppliedCoupon(res.data);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.response?.data?.message || 'Invalid coupon');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponError('');
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setPlacing(true);
    setError('');
    try {
      const shippingAddress = `${form.line1}, ${form.city}, ${form.state} - ${form.pincode}`;
      const res = await api.post('/orders', {
        customerId: customer?.id || null,
        customerName: form.customerName,
        customerEmail: form.customerEmail,
        customerPhone: form.customerPhone,
        shippingAddress,
        shippingLine1: form.line1,
        shippingCity: form.city,
        shippingState: form.state,
        shippingPincode: form.pincode,
        shippingFee,
        paymentMethod,
        couponCode: appliedCoupon?.code || undefined,
        items: items.map((i) => ({ productId: i.productId, variant: i.variant, quantity: i.quantity, image: i.image })),
      });
      const order = res.data;

      if (paymentMethod === 'cod') {
        clearCart();
        navigate('/order-success', { state: { orderNumber: order.orderNumber } });
        return;
      }

      // Online payment via Razorpay
      const { data: rzpOrder } = await api.post('/payments/razorpay/order', { orderId: order.id });

      if (!window.Razorpay) {
        setError('Payment gateway failed to load. Please try Cash on Delivery.');
        setPlacing(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: rzpOrder.keyId,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        name: 'OrgaNatural',
        description: `Order ${order.orderNumber}`,
        order_id: rzpOrder.razorpayOrderId,
        prefill: {
          name: form.customerName,
          email: form.customerEmail,
          contact: form.customerPhone,
        },
        theme: { color: '#323841' },
        handler: async (response) => {
          try {
            await api.post('/payments/razorpay/verify', {
              orderId: order.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            clearCart();
            navigate('/order-success', { state: { orderNumber: order.orderNumber } });
          } catch {
            setError('Payment verification failed. Please contact support.');
          } finally {
            setPlacing(false);
          }
        },
        modal: {
          ondismiss: () => setPlacing(false),
        },
      });
      rzp.open();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to place order');
      setPlacing(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="empty-state">
        <h1 className="h1" style={{ marginBottom: 20 }}>Your cart is empty</h1>
        <Link to="/collections/all" className="btn btn-primary">Continue shopping</Link>
      </div>
    );
  }

  return (
    <div className="cart-page page-width">
      <div>
        <div className="cart-title-row">
          <h1 className="h1">Your cart</h1>
          <Link to="/collections/all" className="text-link">Continue shopping</Link>
        </div>
        {items.map((item) => (
          <div className="cart-line" key={item.key}>
            <div className="thumb">{item.image && <img src={assetUrl(item.image)} alt="" />}</div>
            <div className="info">
              <Link to={item.slug ? `/products/${item.slug}` : '#'}>{item.title}</Link>
              {item.variant && <div className="muted" style={{ fontSize: 14 }}>Size: {item.variant}</div>}
              <div className="muted" style={{ fontSize: 14 }}>{formatMoney(item.price)}</div>
              <button className="remove" onClick={() => removeItem(item.key)}>Remove</button>
            </div>
            <div className="qty-control">
              <button onClick={() => updateQuantity(item.key, item.quantity - 1)} aria-label="Decrease quantity">−</button>
              <span>{item.quantity}</span>
              <button onClick={() => updateQuantity(item.key, item.quantity + 1)} aria-label="Increase quantity">+</button>
            </div>
            <div style={{ fontWeight: 700, minWidth: 70, textAlign: 'right' }}>{formatMoney(item.price * item.quantity)}</div>
          </div>
        ))}
      </div>

      <div className="cart-summary">
        <div className="summary-row"><span>Subtotal</span><span>{formatMoney(subtotal)}</span></div>
        <div className="summary-row"><span>Shipping</span><span>{shippingFee === 0 ? 'Free' : formatMoney(shippingFee)}</span></div>
        {appliedCoupon && (
          <div className="summary-row" style={{ color: 'var(--button)' }}>
            <span>Coupon ({appliedCoupon.code})</span><span>− {formatMoney(discountAmount)}</span>
          </div>
        )}
        {prepaidDiscount > 0 && (
          <div className="summary-row" style={{ color: 'var(--sale)' }}>
            <span>Prepaid offer (10% off)</span><span>− {formatMoney(prepaidDiscount)}</span>
          </div>
        )}
        <div className="summary-row total"><span>Total</span><span>{formatMoney(total)}</span></div>

        {appliedCoupon ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', borderRadius: 6, padding: '8px 12px', marginBottom: 12, fontSize: 13.5 }}>
            <span>✓ Coupon <strong>{appliedCoupon.code}</strong> applied</span>
            <button type="button" onClick={removeCoupon} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: 13 }}>Remove</button>
          </div>
        ) : (
          <form onSubmit={handleApplyCoupon} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <input
              placeholder="Coupon code"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              style={{ flex: 1, padding: '9px 12px', borderRadius: 6, border: '1px solid var(--border)', fontFamily: 'inherit', fontSize: 13.5 }}
            />
            <button type="submit" className="btn btn-outline btn-sm" disabled={applyingCoupon || !couponCode}>
              {applyingCoupon ? '...' : 'Apply'}
            </button>
          </form>
        )}
        {couponError && <div className="error-text" style={{ marginTop: -6 }}>{couponError}</div>}

        {!showCheckout ? (
          <button
            className="btn btn-primary btn-block"
            style={{ marginTop: 16 }}
            onClick={async (event) => {
              try {
                await startShiprocketCheckout({
                  event,
                  items,
                  fallbackUrl: `${window.location.origin}/cart?checkout=1`,
                });
              } catch (err) {
                console.error('Shiprocket checkout unavailable, using our own checkout instead:', err);
                setShowCheckout(true);
              }
            }}
          >
            Proceed to Checkout
          </button>
        ) : (
          <form onSubmit={handlePlaceOrder} style={{ marginTop: 20 }}>
            {error && <div className="error-text">{error}</div>}
            <div className="form-row">
              <label>Full Name</label>
              <input name="customerName" value={form.customerName} onChange={handleChange} required />
            </div>
            <div className="form-row">
              <label>Email</label>
              <input type="email" name="customerEmail" value={form.customerEmail} onChange={handleChange} required />
            </div>
            <div className="form-row">
              <label>Phone</label>
              <input name="customerPhone" value={form.customerPhone} onChange={handleChange} required />
            </div>
            <div className="form-row">
              <label>Address</label>
              <input name="line1" value={form.line1} onChange={handleChange} required />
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
            <div className="form-row">
              <label>Payment Method</label>
              <div style={{ display: 'flex', gap: 14 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 400, fontSize: 14 }}>
                  <input type="radio" name="paymentMethod" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
                  Cash on Delivery
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 400, fontSize: 14 }}>
                  <input type="radio" name="paymentMethod" checked={paymentMethod === 'online'} onChange={() => setPaymentMethod('online')} />
                  Pay Online (UPI / Card) · 10% OFF
                </label>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={placing}>
              {placing ? 'Processing…' : paymentMethod === 'cod' ? 'Place Order · Cash on Delivery' : 'Pay Now'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
