import React from 'react';
import { MessageSquareOff, AlertCircle } from 'lucide-react';
import { ReviewCard } from './ReviewCard';

export const ReviewList = ({
  reviews = [],
  loading,
  error,
  pagination,
  onPageChange,
  onRetry,
}) => {
  if (loading) {
    return (
      <div className="space-y-3" aria-label="Loading reviews">
        {[1, 2].map((n) => (
          <div key={n} className="bg-white rounded-2xl border border-slate-200 p-5 animate-pulse space-y-3">
            <div className="h-4 bg-slate-200 rounded w-1/4" />
            <div className="h-3 bg-slate-100 rounded w-full" />
            <div className="h-3 bg-slate-100 rounded w-2/3" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-6 text-center space-y-2.5">
        <AlertCircle className="w-7 h-7 text-rose-500 mx-auto" />
        <p className="text-xs text-slate-600">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
        <MessageSquareOff className="w-7 h-7 text-slate-400 mx-auto" />
        <p className="text-sm font-bold text-slate-900">No reviews yet</p>
        <p className="text-xs text-slate-500">Be the first to review this property.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {reviews.map((review) => (
        <ReviewCard key={review._id || review.id} review={review} />
      ))}

      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-between pt-3 border-t border-slate-200">
          <p className="text-xs text-slate-500">
            Page {pagination.page} of {pagination.pages}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange?.(pagination.page - 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.pages}
              onClick={() => onPageChange?.(pagination.page + 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReviewList;
