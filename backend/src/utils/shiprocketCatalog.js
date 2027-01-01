// Shared helpers for talking to Shiprocket (Fastrr) Checkout's Catalog APIs and Checkout APIs.
// Spec: https://documenter.getpostman.com/view/25617008/2sB34bL3ig
//
// Shiprocket's catalog wants Shopify-shaped products with a unique long numeric id per
// variant. Each variant keeps a persistent `variantId` (initialized from `productId * 1000 + index`)
// so reordering variants in admin never swaps their Shiprocket catalog IDs or prices.
function getVariantId(productId, variantOrIndex, fallbackIndex = 0) {
  if (variantOrIndex && typeof variantOrIndex === 'object') {
    const id = Number(variantOrIndex.variantId);
    if (Number.isInteger(id) && id > 0) return id;
    return Number(productId) * 1000 + Number(fallbackIndex || 0);
  }
  return Number(productId) * 1000 + Number(variantOrIndex || 0);
}

function parseVariantId(variantId) {
  const n = Number(variantId);
  return { productId: Math.floor(n / 1000), index: n % 1000 };
}

function ensureVariantIds(productId, variants, reservedIds = []) {
  if (!Array.isArray(variants) || !variants.length) return variants;
  const pid = Number(productId);
  const base = pid * 1000;
  const used = new Set();

  const preserved = variants.map((v) => {
    const id = Number(v?.variantId);
    if (Number.isInteger(id) && id > 0 && !used.has(id)) {
      used.add(id);
      return { ...v, variantId: id };
    }
    return { ...v, variantId: null };
  });

  // Keep newly added variants from reusing IDs of recently deleted variants already cached by Shiprocket.
  const floorIds = [...used, ...reservedIds.map(Number).filter((n) => Number.isInteger(n) && n > 0)];
  let nextCandidate = floorIds.length ? Math.max(base, ...floorIds.map((n) => n + 1)) : base;

  return preserved.map((v) => {
    if (v.variantId !== null) return v;
    while (used.has(nextCandidate)) nextCandidate += 1;
    const assigned = nextCandidate;
    used.add(assigned);
    nextCandidate += 1;
    return { ...v, variantId: assigned };
  });
}

function findVariantByShiprocketId(product, rawVariantId) {
  if (!product) return null;
  const variants = effectiveVariants(product);
  const targetId = Number(rawVariantId);
  const byId = variants.find((v) => Number(v.variantId) === targetId);
  if (byId) return byId;
  const { index } = parseVariantId(rawVariantId);
  return variants[index] || null;
}

function findVariantForCheckout(product, variantName) {
  const variants = effectiveVariants(product);
  const idx = variantName ? variants.findIndex((v) => v.name === variantName) : 0;
  const safeIdx = idx === -1 ? 0 : idx;
  return {
    variant: variants[safeIdx],
    variantId: String(getVariantId(product.id, variants[safeIdx], safeIdx)),
  };
}

// A product with no `variants` set is sold as a single SKU — give it one synthetic variant
// (index 0) so it still fits Shiprocket's variants[] shape.
function effectiveVariants(product) {
  const variants = Array.isArray(product.variants) ? product.variants : [];
  if (variants.length) return variants;
  return [{ name: 'Default', price: product.price, discountPrice: product.discountPrice, weight: product.weight }];
}

function serializeProduct(product, assetUrl) {
  const images = (product.images || []).slice().sort((a, b) => a.position - b.position);
  const mainImage = images[0] ? { src: assetUrl(images[0].url) } : undefined;
  const variants = effectiveVariants(product);

  return {
    id: product.id,
    title: product.title,
    body_html: product.description || '',
    vendor: 'OrgaNatural',
    product_type: product.category?.name || '',
    created_at: product.createdAt,
    handle: product.slug,
    updated_at: product.updatedAt,
    tags: '',
    status: product.status === 'active' ? 'active' : 'draft',
    variants: variants.map((v, index) => {
      const price = Number(v.discountPrice ?? v.price ?? product.discountPrice ?? product.price ?? 0);
      const compareAt = Number(v.price ?? product.price ?? 0);
      return {
        id: getVariantId(product.id, v, index),
        title: v.name || 'Default',
        price: price.toFixed(2),
        compare_at_price: compareAt > price ? compareAt.toFixed(2) : null,
        sku: product.sku || `${product.slug}-${index}`,
        quantity: product.stock ?? 0,
        created_at: product.createdAt,
        updated_at: product.updatedAt,
        taxable: true,
        option_values: { Size: v.name || 'Default' },
        grams: Number(v.weight || product.weight || 0),
        image: mainImage,
        weight: Number(v.weight || product.weight || 0) / 1000,
        weight_unit: 'kg',
      };
    }),
    image: mainImage,
    options: [{ name: 'Size', values: variants.map((v) => v.name || 'Default') }],
  };
}

function serializeCollection(category, assetUrl) {
  return {
    id: category.id,
    updated_at: category.updatedAt,
    body_html: category.description || '',
    handle: category.slug,
    image: category.image ? { src: assetUrl(category.image) } : undefined,
    title: category.name,
    created_at: category.createdAt,
  };
}

module.exports = {
  getVariantId,
  parseVariantId,
  ensureVariantIds,
  findVariantByShiprocketId,
  findVariantForCheckout,
  effectiveVariants,
  serializeProduct,
  serializeCollection,
};
