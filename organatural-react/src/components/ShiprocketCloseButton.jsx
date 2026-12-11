import { useEffect, useState } from 'react';
import { closeShiprocketCheckout, installShiprocketCloseListener } from '../utils/shiprocketCheckout';

// Shiprocket's own checkout widget doesn't show a close (X) button in this account's
// configuration, so we render our own on top of it and call the widget's internal close
// function. Mounted once at the app root — see App.jsx — so it works no matter which page
// opened the checkout (Buy Now on a product, or Proceed to Checkout on the cart).
export default function ShiprocketCloseButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    installShiprocketCloseListener();
    const show = () => setOpen(true);
    const hide = () => setOpen(false);
    window.addEventListener('shiprocket:opened', show);
    window.addEventListener('shiprocket:closed', hide);
    return () => {
      window.removeEventListener('shiprocket:opened', show);
      window.removeEventListener('shiprocket:closed', hide);
    };
  }, []);

  if (!open) return null;

  return (
    <button
      type="button"
      className="shiprocket-close-btn"
      aria-label="Close checkout"
      onClick={() => {
        closeShiprocketCheckout();
        setOpen(false);
      }}
    >
      ✕
    </button>
  );
}
