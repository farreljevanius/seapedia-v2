import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { BUYER_NAV } from './BuyerDashboard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Alert from '../../components/common/Alert';
import { api, formatCurrency } from '../../utils/api';
import { useCart } from '../../context/CartContext';

export default function Cart() {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const { refreshCart } = useCart();
  const navigate = useNavigate();

  const load = async () => {
    const data = await api.get('/buyer/cart');
    setCart(data);
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const updateQty = async (itemId, qty) => {
    if (qty < 1) return;
    setBusy(itemId);
    setError('');
    try {
      await api.put(`/buyer/cart/items/${itemId}`, { quantity: qty });
      await load();
      await refreshCart();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  };

  const removeItem = async (itemId) => {
    setBusy(itemId);
    try {
      await api.delete(`/buyer/cart/items/${itemId}`);
      await load();
      await refreshCart();
    } finally {
      setBusy('');
    }
  };

  const clearCart = async () => {
    if (!confirm('Kosongkan seluruh keranjang?')) return;
    await api.delete('/buyer/cart');
    await load();
    await refreshCart();
  };

  if (loading) return <DashboardLayout navItems={BUYER_NAV} title="Keranjang"><div className="flex justify-center py-20"><Spinner size="lg" /></div></DashboardLayout>;

  const items = cart?.items || [];

  return (
    <DashboardLayout navItems={BUYER_NAV} title="Keranjang Belanja">
      {items.length === 0 ? (
        <EmptyState
          icon="🛒"
          title="Keranjang Anda kosong"
          description="Tambahkan produk dari katalog untuk mulai berbelanja."
          action={<Link to="/products"><Button>Jelajahi Produk</Button></Link>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            <div className="flex items-center justify-between rounded-lg bg-harbor-light px-4 py-2.5">
              <p className="text-sm font-medium text-harbor-dark">Toko: {cart.store?.name}</p>
              <button onClick={clearCart} className="text-xs font-medium text-rose-500 hover:underline">
                Kosongkan keranjang
              </button>
            </div>
            <Alert type="error">{error}</Alert>

            {items.map((item) => (
              <Card key={item.id} className="flex items-center gap-4">
                <img src={item.product.imageUrl} alt={item.product.name} className="h-16 w-16 shrink-0 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{item.product.name}</p>
                  <p className="text-sm text-harbor-dark">{formatCurrency(item.product.price)}</p>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-slate-200">
                  <button
                    disabled={busy === item.id}
                    onClick={() => updateQty(item.id, item.quantity - 1)}
                    className="px-2.5 py-1.5 text-slate-500 hover:text-ink disabled:opacity-30"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-sm">{item.quantity}</span>
                  <button
                    disabled={busy === item.id || item.quantity >= item.product.stock}
                    onClick={() => updateQty(item.id, item.quantity + 1)}
                    className="px-2.5 py-1.5 text-slate-500 hover:text-ink disabled:opacity-30"
                  >
                    +
                  </button>
                </div>
                <button onClick={() => removeItem(item.id)} disabled={busy === item.id} className="text-slate-300 hover:text-rose-500">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                  </svg>
                </button>
              </Card>
            ))}
          </div>

          <div>
            <Card>
              <h3 className="text-sm font-semibold text-ink">Ringkasan</h3>
              <div className="mt-3 flex justify-between text-sm text-slate-600">
                <span>Subtotal ({cart.summary.itemCount} barang)</span>
                <span className="font-medium text-ink">{formatCurrency(cart.summary.subtotal)}</span>
              </div>
              <p className="mt-2 text-xs text-slate-400">Ongkir, diskon, dan PPN 12% dihitung saat checkout.</p>
              <Button onClick={() => navigate('/buyer/checkout')} className="mt-4 w-full">
                Lanjut ke Checkout
              </Button>
            </Card>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
