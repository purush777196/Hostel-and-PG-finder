/**
 * Builds standardized pagination metadata for list API responses.
 */
export const buildPaginationMeta = ({ page = 1, limit = 10, totalItems = 0 } = {}) => {
  const safeLimit = Math.max(1, Number(limit) || 10);
  const safeTotal = Math.max(0, Number(totalItems) || 0);
  const safePage = Math.max(1, Number(page) || 1);

  const totalPages = safeTotal === 0 ? 0 : Math.ceil(safeTotal / safeLimit);
  const hasNextPage = safePage < totalPages;
  const hasPrevPage = safePage > 1 && totalPages > 0;

  return {
    page: safePage,
    limit: safeLimit,
    totalItems: safeTotal,
    totalPages,
    hasNextPage,
    hasPrevPage,
  };
};

export default buildPaginationMeta;
