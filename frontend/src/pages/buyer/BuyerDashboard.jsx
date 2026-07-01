import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Spinner from '../../components/common/Spinner';
import StatusBadge from '../../components/StatusBadge';
import { api, formatCurrency, formatDate } from '../../utils/api';
import { IconHome, IconWallet, IconMapPin, IconCart, IconReceipt } from '../../components/icons';

export const BUYER_NAV = [
  { to: '/buyer', label: 'Ringkasan', icon: <IconHome />, end: true },
  { to: '/buyer/wallet', label: 'Wallet', icon: <IconWallet /> },
  { to: '/buyer/addresses', label: 'Alamat', icon: <IconMapPin /> },
  { to: '/buyer/cart', label: 'Keranjang', icon: <IconCart /> },
  { to: '/buyer/orders', label: 'Pesanan Saya', icon: <IconReceipt /> },
];

export default function BuyerDashboard() {
  const [data, setData] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/buyer/wallet'), api.get('/buyer/orders'), api.get('/buyer/report')])
      .then(([wallet, orderList, report]) => {
        setData({ wallet, report });
        setOrders(orderList.slice(0, 5));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <DashboardLayout navItems={BUYER_NAV} title="Ringkasan"><div className="flex justify-center py-20"><Spinner size="lg" /></div></DashboardLayout>;

  return (
    <DashboardLayout navItems={BUYER_NAV} title="Ringkasan Buyer">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs font-medium text-slate-500">Saldo Wallet</p>
          <p className="mt-1 text-xl font-bold text-ink">{formatCurrency(data.wallet.balance)}</p>
          <Link to="/buyer/wallet" className="mt-2 inline-block text-xs font-medium text-harbor hover:underline">Top up →</Link>
        </Card>
        <Card>
          <p className="text-xs font-medium text-slate-500">Total Pesanan</p>
          <p className="mt-1 text-xl font-bold text-ink">{data.report.totalOrders}</p>
          <p className="mt-2 text-xs text-slate-400">{data.report.completedOrders} selesai</p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-slate-500">Total Belanja</p>
          <p className="mt-1 text-xl font-bold text-ink">{formatCurrency(data.report.totalSpent)}</p>
          <p className="mt-2 text-xs text-slate-400">dari pesanan selesai</p>
        </Card>
      </div>

      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink">Pesanan Terbaru</h2>
          <Link to="/buyer/orders" className="text-sm font-medium text-harbor hover:underline">Lihat semua →</Link>
        </div>
        {orders.length === 0 ? (
          <Card><p className="text-sm text-slate-500">Belum ada pesanan. Mulai belanja dari katalog produk.</p></Card>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => (
              <Link key={o.id} to={`/buyer/orders/${o.id}`} className="block">
                <Card className="transition-shadow hover:shadow-lift">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-ink">{o.store?.name}</p>
                      <p className="text-xs text-slate-400">{formatDate(o.createdAt)} · {o.items.length} produk</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-ink">{formatCurrency(o.total)}</p>
                      <StatusBadge status={o.status} />
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
