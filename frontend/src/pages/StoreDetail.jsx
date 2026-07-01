import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../utils/api';
import ProductCard from '../components/ProductCard';
import Spinner from '../components/common/Spinner';
import EmptyState from '../components/common/EmptyState';

export default function StoreDetail() {
  const { id } = useParams();
  const [store, setStore] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get(`/stores/${id}`).then(setStore).catch(() => setStore(null)).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="flex justify-center py-24"><Spinner size="lg" /></div>;
  if (!store) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h2 className="text-xl font-bold text-ink">Toko tidak ditemukan</h2>
        <Link to="/stores" className="mt-3 inline-block text-sm font-medium text-harbor hover:underline">← Kembali</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center gap-4 rounded-xl border border-slate-100 bg-white p-6 shadow-card">
        <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-harbor-light text-2xl font-bold text-harbor-dark">
          {store.name[0]?.toUpperCase()}
        </div>
        <div>
          <h1 className="text-xl font-bold text-ink">{store.name}</h1>
          <p className="mt-1 text-sm text-slate-500">{store.description || 'Toko di SEAPEDIA'}</p>
          <p className="mt-1 text-xs text-slate-400">Dikelola oleh {store.seller?.username}</p>
        </div>
      </div>

      <h2 className="mt-8 text-lg font-semibold text-ink">Produk dari toko ini</h2>
      {store.products?.length === 0 ? (
        <div className="mt-4"><EmptyState icon="📦" title="Belum ada produk" /></div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {store.products?.map((p) => <ProductCard key={p.id} product={{ ...p, store: { id: store.id, name: store.name } }} />)}
        </div>
      )}
    </div>
  );
}
