import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Lock } from 'lucide-react';
import { StarRating } from './StarRating';
import { createReview } from '../../services/reviewService';

export const ReviewForm = ({ propertyId, isAuthenticated = false, onSuccess }) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!isAuthenticated) {
    return (
      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 flex items-center gap-3 text-xs text-slate-600">
        <Lock className="w-4 h-4 text-indigo-600 flex-shrink-0" />
        <span>Please log in to share your rating and review for this property.</span>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (rating < 1 || rating > 5) {
      setError('Please select a star rating between 1 and 5.');
      return;
    }

    const trimmed = comment.trim();
    if (trimmed.length < 5 || trimmed.length > 1000) {
      setError('Comment must be between 5 and 1000 characters.');
      return;
    }

    setError('');
    setSuccess(false);
    setIsSubmitting(true);

    try {
      const result = await createReview(propertyId, { rating, comment: trimmed });
      setRating(0);
      setComment('');
      setSuccess(true);
      onSuccess?.(result.data || result);
    } catch (err) {
      if (err?.status === 409) {
        setError('You have already submitted a review for this property.');
      } else {
        setError(err?.message || 'Failed to submit review. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
      noValidate
    >
      <h3 className="text-base font-bold text-slate-900">Write a Review</h3>

      <div>
        <span className="block text-xs font-semibold text-slate-600 mb-1.5">Your Rating</span>
        <StarRating value={rating} onChange={setRating} size="lg" label="Your rating" />
      </div>

      <div>
        <label htmlFor="review-comment" className="block text-xs font-semibold text-slate-600 mb-1.5">
          Your Review
        </label>
        <textarea
          id="review-comment"
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share your experience about the rooms, food, safety, or location..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div role="status" className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>Thank you! Your review has been published.</span>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-60 transition-colors"
        >
          {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{isSubmitting ? 'Submitting...' : 'Submit Review'}</span>
        </button>
      </div>
    </form>
  );
};

export default ReviewForm;
