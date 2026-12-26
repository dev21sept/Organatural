import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { assetUrl } from '../api/client';
import { formatMoney } from '../utils/money';
import { startShiprocketCheckout } from '../utils/shiprocketCheckout';
import { ArrowRightIcon, CloseIcon, ShieldIcon } from './Icons';

export default function CartDrawer() {
  const {
    items,
    subtotal,
    totalItems,
    updateQuantity,
    removeItem,
    drawerOpen,
    closeDrawer,
  } = useCart();
  const navigate = useNavigate();
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen, closeDrawer]);

  if (!drawerOpen) return null;

  const prepaidSavings = Math.round(subtotal * 0.1);

  const go = (path) => {
    setCheckoutError('');
    closeDrawer();
    navigate(path);
  };

  const handleCheckout = async (event) => {
    if (checkingOut) return;
    setCheckoutError('');
    setCheckingOut(true);
    try {
      await startShiprocketCheckout({ event, items });
      closeDrawer();
    } catch (err) {
      console.error('Shiprocket checkout unavailable:', err);
      setCheckoutError('Unable to open checkout. Please try again.');
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <>
      <div className="drawer-backdrop" onClick={closeDrawer} />
      <aside className="cart-drawer" role="dialog" aria-label="Shopping cart">
        <div className="cart-drawer-head">
          <div>
            <h3>Your Bag</h3>
            <span>{totalItems} {totalItems === 1 ? 'item' : 'items'}</span>
          </div>
          <button type="button" className="icon-btn" onClick={closeDrawer} aria-label="Close bag">
            <CloseIcon />
          </button>
        </div>

        <div className="cart-drawer-body">
          {items.length === 0 ? (
            <div className="cart-drawer-empty">
              <p>Your bag is empty.</p>
              <button type="button" className="btn btn-primary" onClick={() => go('/collections/all')}>
                Explore Healthy Snacks
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div className="drawer-item" key={item.key}>
                <Link
                  to={item.slug ? `/products/${item.slug}` : '#'}
                  onClick={closeDrawer}
                  className="drawer-item-thumb"
                >
                  {item.image && <img src={assetUrl(item.image)} alt={item.title} />}
                </Link>
                <div className="drawer-item-info">
                  <Link
                    to={item.slug ? `/products/${item.slug}` : '#'}
                    onClick={closeDrawer}
                    className="drawer-item-title"
                  >
                    {item.title}
                  </Link>
                  {item.variant && <span className="drawer-item-variant">Pack: {item.variant}</span>}
                  <div className="drawer-item-bottom">
                    <div className="qty-control qty-sm">
                      <button type="button" onClick={() => updateQuantity(item.key, item.quantity - 1)} aria-label="Decrease">−</button>
                      <span>{item.quantity}</span>
                      <button type="button" onClick={() => updateQuantity(item.key, item.quantity + 1)} aria-label="Increase">+</button>
                    </div>
                    <strong>{formatMoney(item.price * item.quantity)}</strong>
                  </div>
                  <button type="button" className="drawer-remove" onClick={() => removeItem(item.key)}>
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="cart-drawer-foot">
            <div className="drawer-prepaid-tip">
              <ShieldIcon width={15} height={15} />
              <span>Save <strong>{formatMoney(prepaidSavings)}</strong> (10% OFF) on Prepaid Checkout</span>
            </div>
            <div className="drawer-subtotal">
              <span>Subtotal</span>
              <strong>{formatMoney(subtotal)}</strong>
            </div>
            {checkoutError && <div className="error-text" style={{ marginBottom: 8 }}>{checkoutError}</div>}
            <button type="button" className="btn btn-primary btn-block" onClick={handleCheckout} disabled={checkingOut}>
              {checkingOut ? 'Opening Checkout…' : <>Proceed to Checkout <ArrowRightIcon width={16} height={16} /></>}
            </button>
            <button type="button" className="btn btn-outline btn-block btn-sm" onClick={() => go('/cart')}>
              View Full Cart &amp; Coupons
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
