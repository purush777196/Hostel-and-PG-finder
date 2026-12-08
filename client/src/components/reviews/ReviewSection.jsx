import React, { useState, useEffect, useCallback } from 'react';
import { getPropertyReviews } from '../../services/reviewService';
import { ReviewSummary } from './ReviewSummary';
import { ReviewForm } from './ReviewForm';
import { ReviewList } from './ReviewList';

export const ReviewSection = ({ propertyId, isAuthenticated = false }) => {
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({ averageRating: 0, reviewCount: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReviews = useCallback(
    async (page = 1) => {
      if (!propertyId) return;
      setLoading(true);
      setError('');
      try {
        const result = await getPropertyReviews(propertyId, { page, limit: 10 });
        setReviews(Array.isArray(result.data) ? result.data : []);
        if (result.summary) setSummary(result.summary);
        if (result.pagination) setPagination(result.pagination);
      } catch (err) {
        setError(err?.message || 'Unable to load reviews.');
      } finally {
        setLoading(false);
      }
    },
    [propertyId]
  );

  useEffect(() => {
    fetchReviews(1);
  }, [fetchReviews]);

  return (
    <section className="space-y-6" aria-labelledby="reviews-section-heading">
      <div>
        <h2 id="reviews-section-heading" className="text-xl font-extrabold text-slate-900">
          Ratings &amp; Reviews
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Verified feedback from residents and visitors.
        </p>
      </div>

      <ReviewSummary summary={summary} reviews={reviews} />

      <ReviewForm
        propertyId={propertyId}
        isAuthenticated={isAuthenticated}
        onSuccess={() => fetchReviews(1)}
      />

      <ReviewList
        reviews={reviews}
        loading={loading}
        error={error}
        pagination={pagination}
        onPageChange={fetchReviews}
        onRetry={() => fetchReviews(pagination.page)}
      />
    </section>
  );
};

export default ReviewSection;
