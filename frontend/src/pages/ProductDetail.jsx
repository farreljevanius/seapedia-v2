import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api, formatCurrency } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import Button from '../components/common/Button';
import Spinner from '../components/common/Spinner';
import Alert from '../components/common/Alert';
import Modal from '../components/common/Modal';

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { refreshCart } = useCart();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [conflict, setConflict] = useState(null);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/products/${id}`)
      .then(setProduct)
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id]);

  const isBuyer = user?.activeRole === 'BUYER';

  const addToCart = async () => {
    setError('');
    setSuccess('');
    setAdding(true);
    try {
      await api.post('/buyer/cart/items', { productId: id, quantity: qty });
      await refreshCart();
      setSuccess('Produk berhasil ditambahkan ke keranjang.');
    } catch (err) {
      if (err.data?.code === 'DIFFERENT_STORE') {
        setConflict(err.data);
      } else {
        setError(err.message);
      }
    } finally {
      setAdding(false);
    }
  };

  const handleClearAndAdd = async () => {
    setAdding(true);
    try {
      await api.delete('/buyer/cart');
      await api.post('/buyer/cart/items', { productId: id, quantity: qty });
      await refreshCart();
      setConflict(null);
      setSuccess('Keranjang dikosongkan dan produk baru ditambahkan.');
    } catch (err) {
      setError(err.message);
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <div className="flex justify-center py-24"><Spinner size="lg" /></div>;
  if (!product) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h2 className="text-xl font-bold text-ink">Produk tidak ditemukan</h2>
        <Link to="/products" className="mt-3 inline-block text-sm font-medium text-harbor hover:underline">
          ← Kembali ke katalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-2xl bg-slate-50">
          <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
        </div>

        <div>
          <Link to={`/stores/${product.store?.id}`} className="text-sm font-medium text-harbor hover:underline">
            {product.store?.name}
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-ink sm:text-3xl">{product.name}</h1>
          <p className="mt-3 text-3xl font-extrabold text-harbor-dark">{formatCurrency(product.price)}</p>
          <p className="mt-1 text-sm text-slate-400">Stok tersedia: {product.stock}</p>

          <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-slate-600">
            {product.description || 'Tidak ada deskripsi untuk produk ini.'}
          </p>

          <div className="mt-8 border-t border-slate-100 pt-6">
            {isBuyer ? (
              <>
                <div className="flex items-center gap-4">
                  <div className="flex items-center rounded-lg border border-slate-200">
                    <button
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="px-3 py-2 text-slate-500 hover:text-ink"
                    >
                      −
                    </button>
                    <span className="w-10 text-center text-sm font-medium">{qty}</span>
                    <button
                      onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                      className="px-3 py-2 text-slate-500 hover:text-ink"
                    >
                      +
                    </button>
                  </div>
                  <Button onClick={addToCart} loading={adding} disabled={product.stock === 0} className="flex-1">
                    {product.stock === 0 ? 'Stok Habis' : 'Tambah ke Keranjang'}
                  </Button>
                </div>
                <div className="mt-3 space-y-2">
                  <Alert type="error">{error}</Alert>
                  <Alert type="success">{success}</Alert>
                </div>
              </>
            ) : user ? (
              <Alert type="info">Beralih ke role Buyer untuk membeli produk ini.</Alert>
            ) : (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm text-slate-600">Masuk sebagai Buyer untuk menambahkan produk ke keranjang.</p>
                <Button onClick={() => navigate('/login')} className="mt-3" size="sm">
                  Masuk
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal open={!!conflict} onClose={() => setConflict(null)} title="Keranjang berisi toko lain">
        <p className="text-sm text-slate-600">
          SEAPEDIA menerapkan <strong>checkout satu toko per keranjang</strong>. Keranjang Anda saat ini berisi
          produk dari toko <strong>{conflict?.currentStoreName}</strong>. Kosongkan keranjang untuk berbelanja
          dari toko <strong>{product.store?.name}</strong>?
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setConflict(null)}>Batal</Button>
          <Button variant="signal" loading={adding} onClick={handleClearAndAdd}>
            Kosongkan &amp; Tambahkan
          </Button>
        </div>
      </Modal>
    </div>
  );
}
