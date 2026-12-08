import React, { useMemo } from 'react';
import { StarRating } from './StarRating';

export const ReviewSummary = ({ summary = { averageRating: 0, reviewCount: 0 }, reviews = [] }) => {
  const { averageRating = 0, reviewCount = 0 } = summary;

  const distribution = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r) => {
      const rounded = Math.round(r.rating);
      if (counts[rounded] !== undefined) counts[rounded] += 1;
    });
    const base = reviews.length || 1;
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: counts[star],
      percent: reviews.length > 0 ? Math.round((counts[star] / base) * 100) : 0,
    }));
  }, [reviews]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center gap-6">
        <div className="text-center sm:text-left sm:pr-6 sm:border-r border-slate-100">
          <p className="text-4xl font-extrabold text-slate-900">
            {reviewCount > 0 ? Number(averageRating).toFixed(1) : '0.0'}
          </p>
          <div className="mt-1.5 flex justify-center sm:justify-start">
            <StarRating value={Math.round(averageRating)} readOnly size="sm" />
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            {reviewCount === 0
              ? 'No reviews yet'
              : `Based on ${reviewCount} review${reviewCount > 1 ? 's' : ''}`}
          </p>
        </div>

        <div className="flex-1 space-y-2">
          {distribution.map((row) => (
            <div key={row.star} className="flex items-center gap-3 text-xs">
              <span className="w-10 font-medium text-slate-600">{row.star} star</span>
              <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-400 rounded-full transition-all"
                  style={{ width: `${row.percent}%` }}
                />
              </div>
              <span className="w-8 text-right text-slate-500">{row.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ReviewSummary;
