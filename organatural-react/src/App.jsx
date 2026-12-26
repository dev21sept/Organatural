import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import Layout from './components/Layout';
import Home from './pages/Home';
import Collection from './pages/Collection';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import OrderSuccess from './pages/OrderSuccess';
import Login from './pages/Login';
import Register from './pages/Register';
import Account from './pages/Account';
import Blog from './pages/Blog';
import BlogPost from './pages/BlogPost';
import SearchResults from './pages/SearchResults';
import Wishlist from './pages/Wishlist';
import Addresses from './pages/Addresses';
import NotFound from './pages/NotFound';
import StaticPage from './pages/StaticPage';
import About from './pages/About';
import ShiprocketCloseButton from './components/ShiprocketCloseButton';

// Admin panel lives at /admin and is code-split: shoppers never download it.
const AdminApp = lazy(() => import('./admin/AdminApp'));

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname, search]);
  return null;
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<div className="empty-state">Loading admin…</div>}>
              <AdminApp />
            </Suspense>
          }
        />
        <Route path="*" element={<Storefront />} />
      </Routes>
    </BrowserRouter>
  );
}

function Storefront() {
  return (
      <AuthProvider>
        <CartProvider>
        <WishlistProvider>
          <ShiprocketCloseButton />
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="collection" element={<Collection />} />
              <Route path="collections/:handle" element={<Collection />} />
              <Route path="pages/about-us" element={<About />} />
              <Route path="pages/:handle" element={<StaticPage />} />
              <Route path="policies/privacy-policy" element={<StaticPage pageKey="privacy-policy" />} />
              <Route path="products/:slug" element={<ProductDetail />} />
              <Route path="cart" element={<Cart />} />
              <Route path="order-success" element={<OrderSuccess />} />
              <Route path="login" element={<Login />} />
              <Route path="register" element={<Register />} />
              <Route path="account" element={<Account />} />
              <Route path="blog" element={<Blog />} />
              <Route path="blog/:slug" element={<BlogPost />} />
              <Route path="search" element={<SearchResults />} />
              <Route path="wishlist" element={<Wishlist />} />
              <Route path="account/addresses" element={<Addresses />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </WishlistProvider>
        </CartProvider>
      </AuthProvider>
  );
}

export default App;
