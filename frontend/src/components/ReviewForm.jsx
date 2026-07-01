import { useState } from 'react';
import { StarInput } from './StarRating';
import { Input, Textarea } from './common/Input';
import Button from './common/Button';
import Alert from './common/Alert';
import { api } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function ReviewForm({ onSubmitted }) {
  const { user } = useAuth();
  const [reviewerName, setReviewerName] = useState(user?.username || '');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!reviewerName.trim() || !comment.trim() || rating === 0) {
      setError('Nama, rating, dan komentar wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/reviews', { reviewerName: reviewerName.trim(), rating, comment: comment.trim() });
      setSuccess('Terima kasih! Ulasan Anda berhasil dikirim.');
      setComment('');
      setRating(0);
      onSubmitted?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-slate-100 bg-white p-6 shadow-card">
      <div>
        <p className="mb-1.5 text-sm font-medium text-ink">Rating Anda</p>
        <StarInput value={rating} onChange={setRating} />
      </div>
      <Input
        label="Nama"
        placeholder="Nama Anda"
        value={reviewerName}
        onChange={(e) => setReviewerName(e.target.value)}
        maxLength={80}
      />
      <Textarea
        label="Komentar"
        placeholder="Bagaimana pengalaman Anda menggunakan SEAPEDIA?"
        rows={3}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={500}
      />
      <Alert type="error">{error}</Alert>
      <Alert type="success">{success}</Alert>
      <Button type="submit" loading={loading} className="w-full sm:w-auto">
        Kirim Ulasan
      </Button>
      <p className="text-xs text-slate-400">
        Ulasan ini tentang pengalaman menggunakan aplikasi SEAPEDIA — tidak perlu checkout atau riwayat transaksi.
      </p>
    </form>
  );
}
