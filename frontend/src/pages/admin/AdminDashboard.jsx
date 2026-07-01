import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import StatusBadge from '../../components/StatusBadge';
import { api, formatCurrency, formatDate } from '../../utils/api';
import { IconHome, IconUsers, IconStore, IconPackage, IconReceipt, IconTag, IconTruck, IconAlert, IconClock } from '../../components/icons';

export const ADMIN_NAV = [
  { to: '/admin', label: 'Monitoring', icon: <IconHome />, end: true },
  { to: '/admin/vouchers', label: 'Voucher', icon: <IconTag /> },
  { to: '/admin/promos', label: 'Promo', icon: <IconTag /> },
];

const STAT_ICONS = {
  totalUsers: <IconUsers />,
  totalStores: <IconStore />,
  totalProducts: <IconPackage />,
  totalOrders: <IconReceipt />,
  totalDeliveryJobs: <IconTruck />,
  overdueCount: <IconAlert />,
};

const STAT_LABELS = {
  totalUsers: 'Total Users',
  totalStores: 'Total Toko',
  totalProducts: 'Total Produk',
  totalOrders: 'Total Pesanan',
  totalDeliveryJobs: 'Job Pengiriman',
  overdueCount: 'Pesanan Overdue',
};

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [message, setMessage] = useState('');
  const [tab, setTab] = useState('orders');

  const load = () => api.get('/admin/dashboard').then(setData);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const handleSimulateNextDay = async () => {
    setSimulating(true);
    setMessage('');
    try {
      const result = await api.post('/admin/simulate-next-day');
      setMessage(
        result.overdueProcessed > 0
          ? `Waktu dimajukan 1 hari. ${result.overdueProcessed} pesanan overdue otomatis dikembalikan/direfund.`
          : 'Waktu dimajukan 1 hari. Tidak ada pesanan overdue baru.'
      );
      await load();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSimulating(false);
    }
  };

  const handleCheckOverdue = async () => {
    setSimulating(true);
    setMessage('');
    try {
      const result = await api.post('/admin/check-overdue');
      setMessage(result.message);
      await load();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSimulating(false);
    }
  };

  if (loading) return <DashboardLayout navItems={ADMIN_NAV} title="Monitoring"><div className="flex justify-center py-20"><Spinner size="lg" /></div></DashboardLayout>;

  return (
    <DashboardLayout navItems={ADMIN_NAV} title="Admin Monitoring">
      <Card className="mb-6 flex flex-col justify-between gap-4 border-role-admin/10 bg-role-adminLight/40 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-slate-500">Waktu Sistem (Simulasi)</p>
          <p className="mt-1 text-lg font-bold text-ink">{formatDate(data.systemTime)}</p>
          <p className="mt-1 text-xs text-slate-400">Gunakan tombol ini untuk mensimulasikan pergantian hari dan memicu penanganan overdue.</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="secondary" size="sm" onClick={handleCheckOverdue} loading={simulating}>
            Cek Overdue Sekarang
          </Button>
          <Button size="sm" onClick={handleSimulateNextDay} loading={simulating}>
            <IconClock /> Simulasikan Hari Berikutnya
          </Button>
        </div>
      </Card>

      <Alert type="info" className="mb-6">{message}</Alert>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {Object.keys(STAT_LABELS).map((key) => (
          <Card key={key} className="text-center">
            <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg bg-role-adminLight text-role-admin">
              {STAT_ICONS[key]}
            </div>
            <p className="mt-2 text-xl font-bold text-ink">{data.stats[key]}</p>
            <p className="text-[11px] text-slate-500">{STAT_LABELS[key]}</p>
          </Card>
        ))}
      </div>

      <div className="mt-8">
        <div className="flex gap-1 overflow-x-auto border-b border-slate-100">
          {['orders', 'users', 'stores', 'products', 'deliveries', 'overdue'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`shrink-0 border-b-2 px-4 py-2.5 text-sm font-medium capitalize transition-colors ${
                tab === t ? 'border-harbor text-harbor' : 'border-transparent text-slate-500 hover:text-ink'
              }`}
            >
              {t === 'overdue' ? `Overdue (${data.overdueOrders.length})` : t}
            </button>
          ))}
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-100 bg-white">
          {tab === 'orders' && (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Buyer</th><th className="px-4 py-3">Toko</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.orders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-mono text-xs">#{o.id.slice(-8).toUpperCase()}</td>
                    <td className="px-4 py-3">{o.buyer?.username}</td>
                    <td className="px-4 py-3">{o.store?.name}</td>
                    <td className="px-4 py-3">{formatCurrency(o.total)}</td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'users' && (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr><th className="px-4 py-3">Username</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Roles</th><th className="px-4 py-3">Terdaftar</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-medium text-ink">{u.username}</td>
                    <td className="px-4 py-3">{u.email}</td>
                    <td className="px-4 py-3">{u.roles.join(', ')}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">{formatDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'stores' && (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr><th className="px-4 py-3">Toko</th><th className="px-4 py-3">Seller</th><th className="px-4 py-3">Produk</th><th className="px-4 py-3">Pesanan</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.stores.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-medium text-ink">{s.name}</td>
                    <td className="px-4 py-3">{s.seller?.username}</td>
                    <td className="px-4 py-3">{s._count?.products}</td>
                    <td className="px-4 py-3">{s._count?.orders}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'products' && (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr><th className="px-4 py-3">Produk</th><th className="px-4 py-3">Toko</th><th className="px-4 py-3">Harga</th><th className="px-4 py-3">Stok</th><th className="px-4 py-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.products.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-medium text-ink">{p.name}</td>
                    <td className="px-4 py-3">{p.store?.name}</td>
                    <td className="px-4 py-3">{formatCurrency(p.price)}</td>
                    <td className="px-4 py-3">{p.stock}</td>
                    <td className="px-4 py-3">{p.isActive ? <span className="text-emerald-600">Aktif</span> : <span className="text-slate-400">Nonaktif</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'deliveries' && (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Driver</th><th className="px-4 py-3">Status Job</th><th className="px-4 py-3">Metode</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.deliveryJobs.map((j) => (
                  <tr key={j.id}>
                    <td className="px-4 py-3 font-mono text-xs">#{j.orderId.slice(-8).toUpperCase()}</td>
                    <td className="px-4 py-3">{j.driver?.username || '-'}</td>
                    <td className="px-4 py-3">{j.status}</td>
                    <td className="px-4 py-3">{j.order?.deliveryMethod}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'overdue' && (
            data.overdueOrders.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">Tidak ada pesanan overdue saat ini.</p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Buyer</th><th className="px-4 py-3">Jatuh Tempo</th><th className="px-4 py-3">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {data.overdueOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="px-4 py-3 font-mono text-xs">#{o.id.slice(-8).toUpperCase()}</td>
                      <td className="px-4 py-3">{o.buyer?.username}</td>
                      <td className="px-4 py-3 text-rose-600">{formatDate(o.dueDate)}</td>
                      <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
