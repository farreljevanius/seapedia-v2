import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';
import ProductCard from '../components/ProductCard';
import ReviewCard from '../components/ReviewCard';
import ReviewForm from '../components/ReviewForm';
import Spinner from '../components/common/Spinner';
import Button from '../components/common/Button';

const ROLES = [
  {
    n: '01',
    title: 'Buyer',
    desc: 'Jelajahi ribuan produk dari berbagai toko, isi saldo wallet, dan checkout dengan aman.',
    color: 'bg-role-buyerLight text-role-buyer',
  },
  {
    n: '02',
    title: 'Seller',
    desc: 'Buka toko, kelola katalog produk, dan proses pesanan masuk dari satu dashboard.',
    color: 'bg-role-sellerLight text-role-seller',
  },
  {
    n: '03',
    title: 'Driver',
    desc: 'Temukan job pengantaran yang tersedia, ambil, dan selesaikan untuk dapat penghasilan.',
    color: 'bg-role-driverLight text-role-driver',
  },
  {
    n: '04',
    title: 'Admin',
    desc: 'Pantau seluruh aktivitas marketplace, kelola diskon, dan tangani pesanan bermasalah.',
    color: 'bg-role-adminLight text-role-admin',
  },
];

export default function Home() {
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadReviews = async () => {
    try {
      const r = await api.get('/reviews');
      setReviews(r.slice(0, 8));
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const [p, r] = await Promise.all([api.get('/products?limit=8'), api.get('/reviews')]);
        setProducts(p.products || []);
        setReviews((r || []).slice(0, 8));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink">
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage: 'radial-gradient(circle at 20% 20%, #0E7C7B 0%, transparent 40%), radial-gradient(circle at 80% 60%, #FF6B4A 0%, transparent 35%)'
        }} />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-harbor-light">
              Satu marketplace, empat peran
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Belanja, berjualan, dan mengantar — semua dalam satu ekosistem SEAPEDIA.
            </h1>
            <p className="mt-5 text-lg text-slate-300">
              SEAPEDIA menghubungkan Penjual, Pembeli, dan Kurir dalam alur transaksi yang transparan: dari
              checkout multi-toko, diskon, hingga pengantaran real-time.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/products">
                <Button size="lg" variant="signal">Mulai Belanja</Button>
              </Link>
              <Link to="/register">
                <Button size="lg" variant="secondary" className="bg-white/5 text-white border-white/20 hover:bg-white/10">
                  Buka Toko Sendiri
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Role showcase */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-harbor">Bukan toko biasa</p>
        <h2 className="mt-2 text-2xl font-bold text-ink sm:text-3xl">Satu marketplace, empat cara berperan</h2>
        <p className="mt-2 max-w-2xl text-slate-500">
          SEAPEDIA adalah marketplace multi-toko — setiap akun dapat memilih peran aktifnya sendiri.
        </p>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ROLES.map((r) => (
            <div key={r.n} className="rounded-xl border border-slate-100 bg-white p-5 shadow-card">
              <span className={`inline-flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold ${r.color}`}>
                {r.n}
              </span>
              <h3 className="mt-3 font-semibold text-ink">{r.title}</h3>
              <p className="mt-1.5 text-sm text-slate-500">{r.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured products */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-harbor">Katalog</p>
              <h2 className="mt-2 text-2xl font-bold text-ink sm:text-3xl">Produk dari berbagai toko</h2>
            </div>
            <Link to="/products" className="hidden text-sm font-medium text-harbor hover:underline sm:block">
              Lihat semua →
            </Link>
          </div>
          {loading ? (
            <div className="flex justify-center py-16"><Spinner /></div>
          ) : (
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {products.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
          <Link to="/products" className="mt-6 block text-center text-sm font-medium text-harbor hover:underline sm:hidden">
            Lihat semua produk →
          </Link>
        </div>
      </section>

      {/* Reviews */}
      <section id="reviews" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-harbor">Kata Pengguna</p>
        <h2 className="mt-2 text-2xl font-bold text-ink sm:text-3xl">Pengalaman menggunakan SEAPEDIA</h2>
        <p className="mt-2 max-w-2xl text-slate-500">
          Ulasan ini tentang pengalaman menggunakan aplikasi — siapa saja boleh berbagi tanpa perlu checkout.
        </p>

        {reviews.length > 0 && (
          <div className="mt-8 flex gap-4 overflow-x-auto pb-4 snap-x">
            {reviews.map((r) => <ReviewCard key={r.id} review={r} />)}
          </div>
        )}

        <div className="mt-8 max-w-xl">
          <ReviewForm onSubmitted={loadReviews} />
        </div>
      </section>
    </div>
  );
}
