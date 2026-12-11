import api from '../api/client';

// Opens Shiprocket (Fastrr) Checkout for the given cart items, from a Buy Now / Proceed to
// Checkout click. Needs the checkout-ui.js script + css loaded (see index.html) and the
// click `event` itself (HeadlessCheckout.addToCart uses it to anchor its popup).
// Spec: https://documenter.getpostman.com/view/25617008/2sB34bL3ig (Checkout UI Flow)
export async function startShiprocketCheckout({ event, items, fallbackUrl }) {
  if (typeof window === 'undefined' || !window.HeadlessCheckout) {
    throw new Error('Shiprocket checkout script has not loaded yet');
  }

  const { data } = await api.post('/shiprocket/checkout-token', {
    items: items.map((i) => ({ productId: i.productId, variant: i.variant, quantity: i.quantity })),
    redirectUrl: `${window.location.origin}/order-success?via=shiprocket`,
  });

  window.HeadlessCheckout.addToCart(event, data.token, {
    fallbackUrl: fallbackUrl || `${window.location.origin}/cart`,
    isInitiatedFromApp: true,
  });
  window.dispatchEvent(new Event('shiprocket:opened'));
}

// The checkout widget's own UI doesn't show a close button in this account's config, so we
// show our own floating one and call its internal close function directly. Found by reading
// checkout-ui.shiprocket.com's script: `HeadlessCheckout.headlessClose` is exposed for this.
export function closeShiprocketCheckout() {
  window.HeadlessCheckout?.headlessClose?.();
  window.dispatchEvent(new Event('shiprocket:closed'));
}

// The widget also reports its own close (e.g. after a successful order) via a global
// callback it calls directly — wire it once so our floating close button can hide itself then too.
let listenerInstalled = false;
export function installShiprocketCloseListener() {
  if (listenerInstalled || typeof window === 'undefined') return;
  listenerInstalled = true;
  const previous = window.srCustomCheckoutCallBackFn;
  window.srCustomCheckoutCallBackFn = (payload) => {
    if (payload?.exitCheckout) window.dispatchEvent(new Event('shiprocket:closed'));
    previous?.(payload);
  };
}
