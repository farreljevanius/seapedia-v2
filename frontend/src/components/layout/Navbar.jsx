import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { ROLE_META } from '../../utils/constants';

const navLink = ({ isActive }) =>
  `text-sm font-medium transition-colors ${isActive ? 'text-harbor' : 'text-slate-600 hover:text-ink'}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const role = user?.activeRole ? ROLE_META[user.activeRole] : null;

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-harbor text-sm font-bold text-white">
              S
            </span>
            <span className="text-lg font-bold tracking-tight text-ink">SEAPEDIA</span>
          </Link>
          <nav className="hidden items-center gap-6 md:flex">
            <NavLink to="/" end className={navLink}>
              Beranda
            </NavLink>
            <NavLink to="/products" className={navLink}>
              Produk
            </NavLink>
            <NavLink to="/stores" className={navLink}>
              Toko
            </NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user?.activeRole === 'BUYER' && (
            <Link
              to="/buyer/cart"
              className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-50 hover:text-ink"
              aria-label="Keranjang"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 1.94-4.693 2.443-7.152.075-.366-.225-.683-.6-.683H5.106M14.25 18.75a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm-6 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z"
                />
              </svg>
              {itemCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-signal px-1 text-[10px] font-bold text-white">
                  {itemCount}
                </span>
              )}
            </Link>
          )}

          {!user && (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="px-3 py-2 text-sm font-medium text-ink hover:text-harbor">
                Masuk
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-harbor px-4 py-2 text-sm font-medium text-white hover:bg-harbor-dark"
              >
                Daftar
              </Link>
            </div>
          )}

          {user && (
            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-3 hover:bg-slate-50"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-harbor-light text-xs font-bold text-harbor-dark">
                  {user.username?.[0]?.toUpperCase()}
                </span>
                <span className="hidden text-sm font-medium text-ink sm:inline">{user.username}</span>
                {role && (
                  <span className={`hidden rounded-full px-2 py-0.5 text-[10px] font-bold sm:inline ${role.bg} ${role.text}`}>
                    {role.label}
                  </span>
                )}
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-slate-100 bg-white p-1.5 shadow-lift">
                    <Link
                      to={role?.path || '/'}
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-lg px-3 py-2 text-sm text-ink hover:bg-slate-50"
                    >
                      Dashboard {role?.label}
                    </Link>
                    {user.roles?.length > 1 && (
                      <Link
                        to="/role-select"
                        onClick={() => setMenuOpen(false)}
                        className="block rounded-lg px-3 py-2 text-sm text-ink hover:bg-slate-50"
                      >
                        Ganti Role Aktif
                      </Link>
                    )}
                    <button
                      onClick={handleLogout}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50"
                    >
                      Keluar
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          <button
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-50 md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Menu"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" />
            </svg>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-100 px-4 py-3 md:hidden">
          <div className="flex flex-col gap-3">
            <NavLink to="/" end className={navLink} onClick={() => setMobileOpen(false)}>
              Beranda
            </NavLink>
            <NavLink to="/products" className={navLink} onClick={() => setMobileOpen(false)}>
              Produk
            </NavLink>
            <NavLink to="/stores" className={navLink} onClick={() => setMobileOpen(false)}>
              Toko
            </NavLink>
            {!user && (
              <div className="flex gap-2 pt-2">
                <Link to="/login" className="flex-1 rounded-lg border border-slate-200 py-2 text-center text-sm font-medium">
                  Masuk
                </Link>
                <Link to="/register" className="flex-1 rounded-lg bg-harbor py-2 text-center text-sm font-medium text-white">
                  Daftar
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
