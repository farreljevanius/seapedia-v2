import { useEffect, useState } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { BUYER_NAV } from './BuyerDashboard';
import Card from '../../components/common/Card';
import Spinner from '../../components/common/Spinner';
import Alert from '../../components/common/Alert';
import StatusBadge from '../../components/StatusBadge';
import OrderStatusTimeline from '../../components/OrderStatusTimeline';
import { api, formatCurrency, formatDate } from '../../utils/api';
import { DELIVERY_METHOD_LABELS } from '../../utils/constants';

export default function OrderDetail() {
  const { id } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/buyer/orders/${id}`).then(setOrder).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <DashboardLayout navItems={BUYER_NAV} title="Detail Pesanan"><div className="flex justify-center py-20"><Spinner size="lg" /></div></DashboardLayout>;
  if (!order) return <DashboardLayout navItems={BUYER_NAV} title="Detail Pesanan"><Card><p className="text-sm text-slate-500">Pesanan tidak ditemukan.</p></Card></DashboardLayout>;

  return (
    <DashboardLayout navItems={BUYER_NAV} title="Detail Pesanan">
      {location.state?.justCreated && <Alert type="success" className="mb-4">Pesanan berhasil dibuat dan pembayaran telah diproses!</Alert>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400">Pesanan #{order.id.slice(-8).toUpperCase()}</p>
                <p className="text-sm font-medium text-ink">{order.store?.name}</p>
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

          {order.driver && (
            <Card>
              <h3 className="text-sm font-semibold text-ink">Kurir</h3>
              <p className="mt-2 text-sm text-slate-600">{order.driver.username}</p>
            </Card>
          )}
        </div>

        <div>
          <Card>
            <h3 className="text-sm font-semibold text-ink">Rincian Pembayaran</h3>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{formatCurrency(order.subtotal)}</span></div>
              <div className="flex justify-between text-slate-600"><span>Diskon</span><span className="text-emerald-600">−{formatCurrency(order.discount)}</span></div>
              <div className="flex justify-between text-slate-600"><span>Pengiriman ({DELIVERY_METHOD_LABELS[order.deliveryMethod]})</span><span>{formatCurrency(order.deliveryFee)}</span></div>
              <div className="flex justify-between text-slate-600"><span>PPN (12%)</span><span>{formatCurrency(order.tax)}</span></div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold text-ink"><span>Total</span><span>{formatCurrency(order.total)}</span></div>
            </div>
            {(order.voucherCode || order.promoCode) && (
              <div className="mt-3 flex flex-wrap gap-2">
                {order.voucherCode && <span className="rounded-full bg-harbor-light px-2 py-1 text-xs font-mono text-harbor-dark">{order.voucherCode}</span>}
                {order.promoCode && <span className="rounded-full bg-signal-light px-2 py-1 text-xs font-mono text-signal-dark">{order.promoCode}</span>}
              </div>
            )}
            <p className="mt-3 text-xs text-slate-400">Dibuat {formatDate(order.createdAt)}</p>
          </Card>
        </div>
      </div>

      <Link to="/buyer/orders" className="mt-6 inline-block text-sm font-medium text-harbor hover:underline">← Kembali ke daftar pesanan</Link>
    </DashboardLayout>
  );
}
