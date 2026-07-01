import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { SELLER_NAV } from './SellerDashboard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import StatusBadge from '../../components/StatusBadge';
import OrderStatusTimeline from '../../components/OrderStatusTimeline';
import { api, formatCurrency, formatDate } from '../../utils/api';

export default function SellerOrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  const load = () => api.get(`/seller/orders/${id}`).then(setOrder);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [id]);

  const handleProcess = async () => {
    setError('');
    setProcessing(true);
    try {
      await api.post(`/seller/orders/${id}/process`);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <DashboardLayout navItems={SELLER_NAV} title="Detail Pesanan"><div className="flex justify-center py-20"><Spinner size="lg" /></div></DashboardLayout>;
  if (!order) return <DashboardLayout navItems={SELLER_NAV} title="Detail Pesanan"><Card><p className="text-sm text-slate-500">Pesanan tidak ditemukan.</p></Card></DashboardLayout>;

  return (
    <DashboardLayout navItems={SELLER_NAV} title="Detail Pesanan">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400">Pesanan #{order.id.slice(-8).toUpperCase()}</p>
                <p className="text-sm font-medium text-ink">Pembeli: {order.buyer?.username}</p>
              </div>
              <StatusBadge status={order.status} />
            </div>

            <div className="mt-4 space-y-3 border-t border-slate-50 pt-4">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <img src={item.product.imageUrl} alt={item.product.name} className="h-12 w-12 rounded-lg object-cover" />
                  <div className="flex-1">
                    <p className="text-sm text-ink">{item.product.name}</p>
                    <p className="text-xs text-slate-400">{item.quantity} × {formatCurrency(item.price)}</p>
                  </div>
                  <p className="text-sm font-medium text-ink">{formatCurrency(item.quantity * item.price)}</p>
                </div>
              ))}
            </div>

            {order.status === 'SEDANG_DIKEMAS' && (
              <div className="mt-4 border-t border-slate-50 pt-4">
                <Alert type="error">{error}</Alert>
                <Button onClick={handleProcess} loading={processing} className="w-full sm:w-auto">
                  Proses Pesanan → Menunggu Pengirim
                </Button>
                <p className="mt-2 text-xs text-slate-400">Setelah diproses, pesanan akan tersedia untuk diambil kurir.</p>
              </div>
            )}
          </Card>

          <Card>
            <h3 className="mb-3 text-sm font-semibold text-ink">Status Pesanan</h3>
            <OrderStatusTimeline status={order.status} statusHistory={order.statusHistory} />
          </Card>

          {order.address && (
            <Card>
              <h3 className="text-sm font-semibold text-ink">Alamat Pengiriman</h3>
              <p className="mt-2 text-sm text-slate-600">{order.address.label} — {order.address.detail}</p>
            </Card>
          )}
        </div>

        <div>
          <Card>
            <h3 className="text-sm font-semibold text-ink">Rincian</h3>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{formatCurrency(order.subtotal)}</span></div>
              <div className="flex justify-between text-slate-600"><span>Diskon</span><span className="text-emerald-600">−{formatCurrency(order.discount)}</span></div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold text-ink"><span>Pendapatan Anda</span><span>{formatCurrency(order.sellerIncome)}</span></div>
            </div>
            <p className="mt-3 text-xs text-slate-400">Dibuat {formatDate(order.createdAt)}</p>
            {order.driver && <p className="mt-2 text-xs text-slate-500">Kurir: {order.driver.username}</p>}
          </Card>
        </div>
      </div>

      <Link to="/seller/orders" className="mt-6 inline-block text-sm font-medium text-harbor hover:underline">← Kembali ke pesanan masuk</Link>
    </DashboardLayout>
  );
}
