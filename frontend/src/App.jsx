import { Routes, Route } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ProtectedRoute from './components/layout/ProtectedRoute';

import Home from './pages/Home';
import ProductList from './pages/ProductList';
import ProductDetail from './pages/ProductDetail';
import StoreList from './pages/StoreList';
import StoreDetail from './pages/StoreDetail';
import Login from './pages/Login';
import Register from './pages/Register';
import RoleSelect from './pages/RoleSelect';
import NotFound from './pages/NotFound';

import BuyerDashboard from './pages/buyer/BuyerDashboard';
import Wallet from './pages/buyer/Wallet';
import Addresses from './pages/buyer/Addresses';
import Cart from './pages/buyer/Cart';
import Checkout from './pages/buyer/Checkout';
import OrderHistory from './pages/buyer/OrderHistory';
import BuyerOrderDetail from './pages/buyer/OrderDetail';

import SellerDashboard from './pages/seller/SellerDashboard';
import ProductManagement from './pages/seller/ProductManagement';
import IncomingOrders from './pages/seller/IncomingOrders';
import SellerOrderDetail from './pages/seller/SellerOrderDetail';

import DriverDashboard from './pages/driver/DriverDashboard';
import FindJobs from './pages/driver/FindJobs';
import JobDetail from './pages/driver/JobDetail';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminVouchers from './pages/admin/AdminVouchers';
import AdminPromos from './pages/admin/AdminPromos';

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="flex-1">
        <Routes>
          {/* Public */}
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<ProductList />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/stores" element={<StoreList />} />
          <Route path="/stores/:id" element={<StoreDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/role-select" element={<RoleSelect />} />

          {/* Buyer */}
          <Route path="/buyer" element={<ProtectedRoute role="BUYER"><BuyerDashboard /></ProtectedRoute>} />
          <Route path="/buyer/wallet" element={<ProtectedRoute role="BUYER"><Wallet /></ProtectedRoute>} />
          <Route path="/buyer/addresses" element={<ProtectedRoute role="BUYER"><Addresses /></ProtectedRoute>} />
          <Route path="/buyer/cart" element={<ProtectedRoute role="BUYER"><Cart /></ProtectedRoute>} />
          <Route path="/buyer/checkout" element={<ProtectedRoute role="BUYER"><Checkout /></ProtectedRoute>} />
          <Route path="/buyer/orders" element={<ProtectedRoute role="BUYER"><OrderHistory /></ProtectedRoute>} />
          <Route path="/buyer/orders/:id" element={<ProtectedRoute role="BUYER"><BuyerOrderDetail /></ProtectedRoute>} />

          {/* Seller */}
          <Route path="/seller" element={<ProtectedRoute role="SELLER"><SellerDashboard /></ProtectedRoute>} />
          <Route path="/seller/products" element={<ProtectedRoute role="SELLER"><ProductManagement /></ProtectedRoute>} />
          <Route path="/seller/orders" element={<ProtectedRoute role="SELLER"><IncomingOrders /></ProtectedRoute>} />
          <Route path="/seller/orders/:id" element={<ProtectedRoute role="SELLER"><SellerOrderDetail /></ProtectedRoute>} />

          {/* Driver */}
          <Route path="/driver" element={<ProtectedRoute role="DRIVER"><DriverDashboard /></ProtectedRoute>} />
          <Route path="/driver/jobs" element={<ProtectedRoute role="DRIVER"><FindJobs /></ProtectedRoute>} />
          <Route path="/driver/jobs/:id" element={<ProtectedRoute role="DRIVER"><JobDetail /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin" element={<ProtectedRoute role="ADMIN"><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/vouchers" element={<ProtectedRoute role="ADMIN"><AdminVouchers /></ProtectedRoute>} />
          <Route path="/admin/promos" element={<ProtectedRoute role="ADMIN"><AdminPromos /></ProtectedRoute>} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      <Footer />
    </div>
  );
}
