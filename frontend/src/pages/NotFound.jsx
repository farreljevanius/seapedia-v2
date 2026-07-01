import { Link } from 'react-router-dom';
import Button from '../components/common/Button';

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <p className="text-6xl font-extrabold text-harbor-light">404</p>
      <h1 className="mt-4 text-xl font-bold text-ink">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-sm text-slate-500">Halaman yang Anda cari tidak tersedia atau sudah dipindahkan.</p>
      <Link to="/" className="mt-6">
        <Button>Kembali ke Beranda</Button>
      </Link>
    </div>
  );
}
