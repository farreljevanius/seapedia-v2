import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';
import Spinner from '../components/common/Spinner';
import EmptyState from '../components/common/EmptyState';

export default function StoreList() {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/stores').then(setStores).finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-ink">Toko di SEAPEDIA</h1>
      <p className="mt-1 text-sm text-slate-500">SEAPEDIA adalah marketplace multi-toko — jelajahi semua penjual yang terdaftar.</p>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : stores.length === 0 ? (
        <div className="mt-8"><EmptyState icon="🏬" title="Belum ada toko" description="Toko akan muncul di sini setelah Seller mendaftar." /></div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stores.map((s) => (
            <Link
              key={s.id}
              to={`/stores/${s.id}`}
              className="rounded-xl border border-slate-100 bg-white p-5 shadow-card transition-shadow hover:shadow-lift"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-harbor-light text-lg font-bold text-harbor-dark">
                {s.name[0]?.toUpperCase()}
              </div>
              <h3 className="mt-3 font-semibold text-ink">{s.name}</h3>
              <p className="mt-1 line-clamp-2 text-sm text-slate-500">{s.description || 'Toko di SEAPEDIA'}</p>
              <p className="mt-3 text-xs text-slate-400">{s._count?.products ?? 0} produk</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
