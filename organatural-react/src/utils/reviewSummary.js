import api from '../api/client';

const summaryCache = new Map();
const inflightRequests = new Map();

export function getCachedReviewSummary(productId) {
  return summaryCache.get(productId) || null;
}

export function fetchProductReviewSummary(productId) {
  if (!productId) return Promise.resolve({ average: null, count: 0 });
  if (summaryCache.has(productId)) return Promise.resolve(summaryCache.get(productId));
  if (inflightRequests.has(productId)) return inflightRequests.get(productId);

  const request = api
    .get(`/reviews/product/${productId}`)
    .then((res) => {
      const summary = {
        average: res.data?.average ?? null,
        count: Number(res.data?.count || 0),
      };
      summaryCache.set(productId, summary);
      return summary;
    })
    .catch(() => ({ average: null, count: 0 }))
    .finally(() => {
      inflightRequests.delete(productId);
    });

  inflightRequests.set(productId, request);
  return request;
}
