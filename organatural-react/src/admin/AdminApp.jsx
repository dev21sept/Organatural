import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import Products from './pages/Products';
import ProductForm from './pages/ProductForm';
import Categories from './pages/Categories';
import Customers from './pages/Customers';
import Blog from './pages/Blog';
import Reviews from './pages/Reviews';
import Coupons from './pages/Coupons';
import ShiprocketLogs from './pages/ShiprocketLogs';
import './admin.css';

// Mounted at /admin/* by the main App. Loaded lazily, so shoppers never download admin code.
export default function AdminApp() {
  return (
    <div className="admin-app">
      <AuthProvider>
        <Routes>
          {/* Admins sign in on the website's own /login page */}
          <Route path="login" element={<Navigate to="/login" replace />} />
          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="orders" element={<Orders />} />
            <Route path="products" element={<Products />} />
            <Route path="products/new" element={<ProductForm />} />
            <Route path="products/:id" element={<ProductForm />} />
            <Route path="categories" element={<Categories />} />
            <Route path="customers" element={<Customers />} />
            <Route path="blog" element={<Blog />} />
            <Route path="reviews" element={<Reviews />} />
            <Route path="coupons" element={<Coupons />} />
            <Route path="shiprocket-logs" element={<ShiprocketLogs />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </div>
  );
}
