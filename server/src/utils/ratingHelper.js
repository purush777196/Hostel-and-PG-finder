export const RATING_CATEGORIES = [
  'cleanliness',
  'food',
  'safety',
  'wifi',
  'valueForMoney',
];

const toFiniteNumber = (value) => {
  if (
    value === null ||
    value === undefined ||
    typeof value === 'boolean' ||
    typeof value === 'object' ||
    (typeof value === 'string' && value.trim() === '')
  ) {
    return null;
  }

  const num = Number(value);
  return Number.isFinite(num) ? num : null;
};

const parseValidScore = (value) => {
  const num = toFiniteNumber(value);
  return num !== null && num >= 1 && num <= 5 ? num : null;
};

/**
 * Clamps a numeric rating into [1, 5] rounded to 1 decimal place, or returns null.
 */
export const clampRating = (value) => {
  const num = toFiniteNumber(value);
  if (num === null) {
    return null;
  }

  const clamped = Math.min(5, Math.max(1, num));
  return Number(clamped.toFixed(1));
};

/**
 * Computes per-category average ratings (rounded to 1 decimal place) across reviews.
 */
export const calculateCategoryAverages = (reviews = []) => {
  const averages = {};
  for (const category of RATING_CATEGORIES) {
    averages[category] = 0;
  }

  if (!Array.isArray(reviews) || reviews.length === 0) {
    return averages;
  }

  for (const category of RATING_CATEGORIES) {
    let sum = 0;
    let count = 0;

    for (const review of reviews) {
      const rawScore =
        review?.ratings?.[category] !== undefined
          ? review.ratings[category]
          : review?.[category];
      const score = parseValidScore(rawScore);
      if (score !== null) {
        sum += score;
        count += 1;
      }
    }

    averages[category] = count > 0 ? Number((sum / count).toFixed(1)) : 0;
  }

  return averages;
};

/**
 * Summarizes overall rating, total review count, star distribution, and category averages.
 */
export const summarizePropertyRatings = (reviews = []) => {
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const list = Array.isArray(reviews) ? reviews : [];

  let totalReviews = 0;
  let ratingSum = 0;

  for (const review of list) {
    const score = parseValidScore(review?.rating);
    if (score !== null) {
      totalReviews += 1;
      ratingSum += score;
      distribution[Math.round(score)] += 1;
    }
  }

  const averageRating =
    totalReviews > 0 ? Number((ratingSum / totalReviews).toFixed(1)) : 0;

  return {
    totalReviews,
    averageRating,
    distribution,
    categoryAverages: calculateCategoryAverages(list),
  };
};

/**
 * Maps an average rating and review count to a human-readable rating tier label.
 */
export const getRatingLabel = (averageRating, totalReviews = 1) => {
  const total = toFiniteNumber(totalReviews);
  const avg = toFiniteNumber(averageRating);

  if (total === null || total <= 0 || avg === null || avg <= 0) {
    return 'New Listing';
  }

  if (avg >= 4.5) return 'Exceptional';
  if (avg >= 4.0) return 'Very Good';
  if (avg >= 3.0) return 'Good';
  return 'Fair';
};
