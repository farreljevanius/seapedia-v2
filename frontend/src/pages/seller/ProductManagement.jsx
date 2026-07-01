import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { SELLER_NAV } from './SellerDashboard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { Input, Textarea } from '../../components/common/Input';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { api, formatCurrency } from '../../utils/api';

const EMPTY_FORM = { name: '', description: '', price: '', stock: '', imageUrl: '' };

export default function ProductManagement() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = () => api.get('/seller/products').then(setProducts);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({ name: p.name, description: p.description || '', price: String(p.price), stock: String(p.stock), imageUrl: p.imageUrl || '' });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.price || !form.stock) {
      setError('Nama, harga, dan stok wajib diisi.');
      return;
    }
    setSubmitting(true);
    try {
      if (editing) {
        await api.put(`/seller/products/${editing.id}`, form);
      } else {
        await api.post('/seller/products', form);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Hapus produk ini? Produk tidak akan tampil lagi di katalog publik.')) return;
    await api.delete(`/seller/products/${id}`);
    await load();
  };

  if (loading) return <DashboardLayout navItems={SELLER_NAV} title="Produk"><div className="flex justify-center py-20"><Spinner size="lg" /></div></DashboardLayout>;

  const activeProducts = products.filter((p) => p.isActive);

  return (
    <DashboardLayout navItems={SELLER_NAV} title="Kelola Produk">
      <div className="mb-4 flex justify-end">
        <Button onClick={openCreate}>+ Tambah Produk</Button>
      </div>

      {activeProducts.length === 0 ? (
        <EmptyState icon="📦" title="Belum ada produk" description="Tambahkan produk pertama Anda untuk mulai berjualan." action={<Button onClick={openCreate}>Tambah Produk</Button>} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activeProducts.map((p) => (
            <Card key={p.id} padded={false} className="overflow-hidden">
              <img src={p.imageUrl} alt={p.name} className="h-40 w-full object-cover" />
              <div className="p-4">
                <p className="truncate text-sm font-medium text-ink">{p.name}</p>
                <p className="mt-1 text-sm font-bold text-harbor-dark">{formatCurrency(p.price)}</p>
                <p className="mt-1 text-xs text-slate-400">Stok: {p.stock}</p>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="secondary" className="flex-1" onClick={() => openEdit(p)}>Edit</Button>
                  <Button size="sm" variant="danger" onClick={() => handleDelete(p.id)}>Hapus</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Produk' : 'Tambah Produk'}>
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input label="Nama Produk" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Textarea label="Deskripsi" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Harga (Rp)" type="number" min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            <Input label="Stok" type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
          </div>
          <Input label="URL Gambar (opsional)" placeholder="https://..." value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
          <Alert type="error">{error}</Alert>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" loading={submitting}>{editing ? 'Simpan Perubahan' : 'Tambah Produk'}</Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
