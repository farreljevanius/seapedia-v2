import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { BUYER_NAV } from './BuyerDashboard';
import Card from '../../components/common/Card';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { api, formatCurrency, formatDate } from '../../utils/api';

export default function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/buyer/orders').then(setOrders).finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout navItems={BUYER_NAV} title="Pesanan Saya">
      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : orders.length === 0 ? (
        <EmptyState icon="📦" title="Belum ada pesanan" description="Riwayat pesanan Anda akan muncul di sini." />
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link key={o.id} to={`/buyer/orders/${o.id}`}>
              <Card className="transition-shadow hover:shadow-lift">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-slate-400">#{o.id.slice(-8).toUpperCase()} · {formatDate(o.createdAt)}</p>
                    <p className="mt-1 text-sm font-medium text-ink">{o.store?.name}</p>
                    <p className="mt-1 text-xs text-slate-500">{o.items.map((i) => i.product.name).join(', ')}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-ink">{formatCurrency(o.total)}</p>
                    <div className="mt-1"><StatusBadge status={o.status} /></div>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
