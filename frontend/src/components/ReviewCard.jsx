import { StarRating } from './StarRating';
import { formatDate } from '../utils/api';

// IMPORTANT: comment/reviewerName are rendered as plain JSX text content
// (never via dangerouslySetInnerHTML), so React escapes any HTML/script
// automatically — this is the frontend half of the XSS-safety requirement.
export default function ReviewCard({ review }) {
  return (
    <div className="shrink-0 snap-start rounded-xl border border-slate-100 bg-white p-5 shadow-card sm:w-80">
      <StarRating rating={review.rating} />
      <p className="mt-3 text-sm leading-relaxed text-slate-600">{review.comment}</p>
      <div className="mt-4 flex items-center justify-between border-t border-slate-50 pt-3">
        <p className="text-sm font-semibold text-ink">{review.reviewerName}</p>
        <p className="text-xs text-slate-400">{formatDate(review.createdAt)}</p>
      </div>
    </div>
  );
}
