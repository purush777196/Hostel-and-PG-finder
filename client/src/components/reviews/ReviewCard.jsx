import React from 'react';
import { User } from 'lucide-react';
import { StarRating } from './StarRating';

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const ReviewCard = ({ review }) => {
  const reviewerName =
    review?.userId && typeof review.userId === 'object' ? review.userId.name : null;

  return (
    <article className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <User className="w-4 h-4" />
          </div>
          <div>
            {reviewerName && (
              <p className="text-sm font-bold text-slate-900">{reviewerName}</p>
            )}
            <p className="text-[11px] text-slate-400">{formatDate(review?.createdAt)}</p>
          </div>
        </div>
        <StarRating value={review?.rating || 0} readOnly size="sm" />
      </div>

      <p className="text-sm text-slate-700 leading-relaxed">{review?.comment}</p>
    </article>
  );
};

export default ReviewCard;
