import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { BUYER_NAV } from './BuyerDashboard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { Input, Select } from '../../components/common/Input';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import { api, formatCurrency } from '../../utils/api';
import { DELIVERY_METHOD_LABELS, DELIVERY_METHOD_INFO } from '../../utils/constants';
import { useCart } from '../../context/CartContext';

export default function Checkout() {
  const [cart, setCart] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(true);

  const [addressId, setAddressId] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState('REGULAR');
  const [voucherCode, setVoucherCode] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [discountPreview, setDiscountPreview] = useState({ voucherDiscount: 0, promoDiscount: 0, errors: [] });
  const [validating, setValidating] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { refreshCart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([api.get('/buyer/cart'), api.get('/buyer/addresses'), api.get('/buyer/wallet')]).then(
      ([c, a, w]) => {
        setCart(c);
        setAddresses(a);
        setWallet(w);
        const def = a.find((x) => x.isDefault) || a[0];
        if (def) setAddressId(def.id);
      }
    ).finally(() => setLoading(false));
  }, []);

  const subtotal = cart?.summary?.subtotal || 0;
  const deliveryFee = DELIVERY_METHOD_INFO[deliveryMethod]?.fee || 0;
  const totalDiscount = (discountPreview.voucherDiscount || 0) + (discountPreview.promoDiscount || 0);
  const afterDiscount = Math.max(0, subtotal - totalDiscount);
  const tax = Math.round(afterDiscount * 0.12);
  const total = afterDiscount + tax + deliveryFee;
  const insufficientBalance = wallet && wallet.balance < total;

  const handleApplyDiscount = async () => {
    setValidating(true);
    try {
      const result = await api.post('/discounts/validate', { voucherCode, promoCode, subtotal });
      setDiscountPreview(result);
    } catch (err) {
      setDiscountPreview({ voucherDiscount: 0, promoDiscount: 0, errors: [err.message] });
    } finally {
      setValidating(false);
    }
  };

  const handleCheckout = async () => {
    setError('');
    if (!addressId) {
      setError('Pilih alamat pengiriman terlebih dahulu.');
      return;
    }
    setSubmitting(true);
    try {
      const order = await api.post('/buyer/checkout', {
        addressId,
        deliveryMethod,
        voucherCode: voucherCode || undefined,
        promoCode: promoCode || undefined,
      });
      await refreshCart();
      navigate(`/buyer/orders/${order.id}`, { state: { justCreated: true } });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <DashboardLayout navItems={BUYER_NAV} title="Checkout"><div className="flex justify-center py-20"><Spinner size="lg" /></div></DashboardLayout>;

  if (!cart || cart.items.length === 0) {
    return (
      <DashboardLayout navItems={BUYER_NAV} title="Checkout">
        <Card>
          <p className="text-sm text-slate-500">Keranjang Anda kosong.</p>
          <Link to="/products"><Button className="mt-3">Jelajahi Produk</Button></Link>
        </Card>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout navItems={BUYER_NAV} title="Checkout">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h3 className="text-sm font-semibold text-ink">Alamat Pengiriman</h3>
            {addresses.length === 0 ? (
              <Alert type="warning" className="mt-3">
                Anda belum memiliki alamat. <Link to="/buyer/addresses" className="underline">Tambahkan alamat</Link> terlebih dahulu.
              </Alert>
            ) : (
              <Select className="mt-3" value={addressId} onChange={(e) => setAddressId(e.target.value)}>
                {addresses.map((a) => (
                  <option key={a.id} value={a.id}>{a.label} — {a.detail}</option>
                ))}
              </Select>
            )}
          </Card>

          <Card>
            <h3 className="text-sm font-semibold text-ink">Metode Pengiriman</h3>
            <div className="mt-3 space-y-2">
              {Object.keys(DELIVERY_METHOD_LABELS).map((method) => (
                <label
                  key={method}
                  className={`flex cursor-pointer items-center justify-between rounded-lg border p-3 transition-colors ${
                    deliveryMethod === method ? 'border-harbor bg-harbor-light' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="delivery"
                      checked={deliveryMethod === method}
                      onChange={() => setDeliveryMethod(method)}
                      className="h-4 w-4 text-harbor focus:ring-harbor"
                    />
                    <div>
                      <p className="text-sm font-medium text-ink">{DELIVERY_METHOD_LABELS[method]}</p>
                      <p className="text-xs text-slate-500">{DELIVERY_METHOD_INFO[method].desc} · Estimasi {DELIVERY_METHOD_INFO[method].sla}</p>
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-ink">{formatCurrency(DELIVERY_METHOD_INFO[method].fee)}</p>
                </label>
              ))}
            </div>
          </Card>

          <Card>
            <h3 className="text-sm font-semibold text-ink">Voucher &amp; Promo</h3>
            <p className="mt-1 text-xs text-slate-500">
              Voucher dan Promo dapat digabungkan. Voucher dihitung lebih dulu dari subtotal, lalu Promo dari sisa setelah Voucher.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input placeholder="Kode Voucher" value={voucherCode} onChange={(e) => setVoucherCode(e.target.value.toUpperCase())} />
              <Input placeholder="Kode Promo" value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} />
            </div>
            <Button variant="secondary" size="sm" className="mt-3" loading={validating} onClick={handleApplyDiscount}>
              Terapkan Kode
            </Button>
            {discountPreview.errors?.length > 0 && (
              <div className="mt-3 space-y-1">
                {discountPreview.errors.map((e, i) => <Alert type="error" key={i}>{e}</Alert>)}
              </div>
            )}
            {totalDiscount > 0 && (
              <Alert type="success" className="mt-3">
                Diskon berhasil diterapkan: {formatCurrency(totalDiscount)}
              </Alert>
            )}
          </Card>
        </div>

        <div>
          <Card className="sticky top-20">
            <h3 className="text-sm font-semibold text-ink">Ringkasan Pembayaran</h3>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span><span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Diskon</span><span className="text-emerald-600">−{formatCurrency(totalDiscount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Biaya Pengiriman</span><span>{formatCurrency(deliveryFee)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>PPN (12%)</span><span>{formatCurrency(tax)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold text-ink">
                <span>Total</span><span>{formatCurrency(total)}</span>
              </div>
            </div>

            <div className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
              Saldo wallet Anda: <strong className={insufficientBalance ? 'text-rose-600' : 'text-ink'}>{formatCurrency(wallet?.balance)}</strong>
            </div>

            {insufficientBalance && <Alert type="error" className="mt-3">Saldo wallet tidak mencukupi untuk menyelesaikan pesanan ini.</Alert>}
            <Alert type="error" className="mt-3">{error}</Alert>

            <Button
              onClick={handleCheckout}
              loading={submitting}
              disabled={insufficientBalance || addresses.length === 0}
              className="mt-4 w-full"
            >
              Bayar Sekarang
            </Button>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
