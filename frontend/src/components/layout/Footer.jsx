import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-slate-100 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          <div className="col-span-2 sm:col-span-1">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-harbor text-xs font-bold text-white">
                S
              </span>
              <span className="text-base font-bold text-ink">SEAPEDIA</span>
            </div>
            <p className="mt-3 text-sm text-slate-500">
              Marketplace terpadu yang menghubungkan Penjual, Pembeli, dan Kurir dalam satu ekosistem.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-ink">Jelajahi</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li><Link to="/products" className="hover:text-harbor">Produk</Link></li>
              <li><Link to="/stores" className="hover:text-harbor">Toko</Link></li>
              <li><Link to="/#reviews" className="hover:text-harbor">Ulasan</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-ink">Akun</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li><Link to="/login" className="hover:text-harbor">Masuk</Link></li>
              <li><Link to="/register" className="hover:text-harbor">Daftar Akun</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-ink">Peran</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li>Buyer · Belanja &amp; lacak pesanan</li>
              <li>Seller · Kelola toko &amp; produk</li>
              <li>Driver · Antar pesanan</li>
            </ul>
          </div>
        </div>
        <div className="mt-10 border-t border-slate-100 pt-6 text-xs text-slate-400">
          © {new Date().getFullYear()} SEAPEDIA. Dibangun untuk Software Engineering Academy COMPFEST 18.
        </div>
      </div>
    </footer>
  );
}
