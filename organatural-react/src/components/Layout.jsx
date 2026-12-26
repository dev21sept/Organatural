import { NavLink, Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import CartDrawer from './CartDrawer';
import Snowfall from './Snowfall';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { SITE } from '../siteConfig';
import { AccountIcon, CartIcon, HeartIcon, HomeIcon, ShopIcon, WhatsAppIcon } from './Icons';

export default function Layout() {
  const { totalItems, openDrawer } = useCart();
  const { customer } = useAuth();
  const accountPath = localStorage.getItem('admin_token')
    ? '/admin'
    : customer
      ? '/account'
      : '/login';

  return (
    <>
      <Snowfall />
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />

      <a
        href={SITE.whatsappLink}
        target="_blank"
        rel="noreferrer"
        className="floating-whatsapp"
        aria-label="Chat with OrgaNatural on WhatsApp"
      >
        <WhatsAppIcon />
        <span>Order Help</span>
      </a>

      <nav className="mobile-bottom-nav mobile-only" aria-label="Mobile quick navigation">
        <NavLink to="/" end>
          <HomeIcon width={20} height={20} />
          <span>Home</span>
        </NavLink>
        <NavLink to="/collections/all">
          <ShopIcon width={20} height={20} />
          <span>Shop</span>
        </NavLink>
        <NavLink to="/wishlist">
          <HeartIcon width={20} height={20} />
          <span>Saved</span>
        </NavLink>
        <NavLink to={accountPath}>
          <AccountIcon width={20} height={20} />
          <span>{customer ? 'Account' : 'Login'}</span>
        </NavLink>
        <button type="button" onClick={openDrawer} className="mbn-cart" aria-label="Open Cart">
          <CartIcon width={20} height={20} />
          {totalItems > 0 && <span className="mbn-badge">{totalItems}</span>}
          <span>Cart</span>
        </button>
      </nav>
    </>
  );
}
