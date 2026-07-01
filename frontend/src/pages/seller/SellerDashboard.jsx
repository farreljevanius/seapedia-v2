import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { Input, Textarea } from '../../components/common/Input';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import StatusBadge from '../../components/StatusBadge';
import { api, formatCurrency, formatDate } from '../../utils/api';
import { IconHome, IconPackage, IconReceipt } from '../../components/icons';

export const SELLER_NAV = [
  { to: '/seller', label: 'Ringkasan', icon: <IconHome />, end: true },
  { to: '/seller/products', label: 'Produk', icon: <IconPackage /> },
  { to: '/seller/orders', label: 'Pesanan Masuk', icon: <IconReceipt /> },
];

export default function SellerDashboard() {
  const [store, setStore] = useState(null);
  const [storeForm, setStoreForm] = useState({ name: '', description: '' });
  const [report, setReport] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [editingStore, setEditingStore] = useState(false);

  const load = async () => {
    try {
      const s = await api.get('/seller/store/me');
      setStore(s);
      setStoreForm({ name: s.name, description: s.description || '' });
      const [r, o] = await Promise.all([api.get('/seller/report'), api.get('/seller/orders')]);
      setReport(r);
      setOrders(o.slice(0, 5));
    } catch {
      setStore(null);
      setEditingStore(true);
    }
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const handleSaveStore = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!storeForm.name.trim()) {
      setError('Nama toko wajib diisi.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/seller/store', storeForm);
      setSuccess('Profil toko berhasil disimpan.');
      setEditingStore(false);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <DashboardLayout navItems={SELLER_NAV} title="Ringkasan"><div className="flex justify-center py-20"><Spinner size="lg" /></div></DashboardLayout>;

  return (
    <DashboardLayout navItems={SELLER_NAV} title="Ringkasan Seller">
      {!store || editingStore ? (
        <Card className="max-w-lg">
          <h3 className="text-sm font-semibold text-ink">{store ? 'Edit Profil Toko' : 'Buat Toko Anda'}</h3>
          <p className="mt-1 text-xs text-slate-500">Nama toko bersifat unik di seluruh SEAPEDIA dan akan tampil ke pembeli.</p>
          <form onSubmit={handleSaveStore} className="mt-4 space-y-3">
            <Input label="Nama Toko" value={storeForm.name} onChange={(e) => setStoreForm({ ...storeForm, name: e.target.value })} />
            <Textarea label="Deskripsi" rows={3} value={storeForm.description} onChange={(e) => setStoreForm({ ...storeForm, description: e.target.value })} />
            <Alert type="error">{error}</Alert>
            <Alert type="success">{success}</Alert>
            <div className="flex gap-2">
              <Button type="submit" loading={submitting}>Simpan</Button>
              {store && <Button type="button" variant="secondary" onClick={() => setEditingStore(false)}>Batal</Button>}
            </div>
          </form>
        </Card>
      ) : (
        <>
          <Card className="mb-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Toko Anda</p>
              <p className="text-lg font-bold text-ink">{store.name}</p>
              <p className="text-sm text-slate-500">{store.description}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setEditingStore(true)}>Edit Toko</Button>
          </Card>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card>
              <p className="text-xs font-medium text-slate-500">Pendapatan</p>
              <p className="mt-1 text-xl font-bold text-ink">{formatCurrency(report.totalIncome)}</p>
            </Card>
            <Card>
              <p className="text-xs font-medium text-slate-500">Total Pesanan</p>
              <p className="mt-1 text-xl font-bold text-ink">{report.totalOrders}</p>
            </Card>
            <Card>
              <p className="text-xs font-medium text-slate-500">Produk Terdaftar</p>
              <p className="mt-1 text-xl font-bold text-ink">{store._count?.products ?? 0}</p>
            </Card>
          </div>

          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-ink">Pesanan Masuk Terbaru</h2>
              <Link to="/seller/orders" className="text-sm font-medium text-harbor hover:underline">Lihat semua →</Link>
            </div>
            {orders.length === 0 ? (
              <Card><p className="text-sm text-slate-500">Belum ada pesanan masuk.</p></Card>
            ) : (
              <div className="space-y-3">
                {orders.map((o) => (
                  <Link key={o.id} to={`/seller/orders/${o.id}`}>
                    <Card className="flex items-center justify-between transition-shadow hover:shadow-lift">
                      <div>
                        <p className="text-sm font-medium text-ink">{o.buyer?.username}</p>
                        <p className="text-xs text-slate-400">{formatDate(o.createdAt)} · {o.items.length} produk</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-ink">{formatCurrency(o.total)}</p>
                        <StatusBadge status={o.status} />
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
