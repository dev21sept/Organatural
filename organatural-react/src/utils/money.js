export function formatMoney(n) {
  return `Rs. ${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function getVariants(product) {
  let v = product?.variants;
  if (typeof v === 'string') {
    try { v = JSON.parse(v); } catch { v = null; }
  }
  return Array.isArray(v) ? v : [];
}

// Selling price and MRP for a product, or for one of its variants.
export function priceOf(product, variant) {
  const src = variant || product;
  const price = Number(src.price);
  const sale = src.discountPrice ? Number(src.discountPrice) : null;
  return { now: sale ?? price, was: sale && sale < price ? price : null };
}

// Card price: the cheapest variant, prefixed with "From" when there are several options.
export function cardPrice(product) {
  const variants = getVariants(product);
  if (variants.length === 0) return { ...priceOf(product), from: false };
  const cheapest = variants.reduce((a, b) => (priceOf(product, b).now < priceOf(product, a).now ? b : a));
  return { ...priceOf(product, cheapest), from: variants.length > 1 };
}
