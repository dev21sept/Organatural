// Shared helpers for talking to Shiprocket (Fastrr) Checkout's Catalog APIs and Checkout APIs.
// Spec: https://documenter.getpostman.com/view/25617008/2sB34bL3ig
//
// Shiprocket's catalog wants Shopify-shaped products with a unique long numeric id per
// variant. Our products only have a `variants` array of plain objects ({name, price,
// discountPrice, weight}) with no id of their own, so we synthesize one deterministically:
// variantId = productId * 1000 + variantIndex. getVariantId/parseVariantId are the one
// place this scheme lives — keep both catalog serialization and checkout-token creation
// going through them so the ids always agree.
function getVariantId(productId, index) {
  return productId * 1000 + index;
}

function parseVariantId(variantId) {
  const n = Number(variantId);
  return { productId: Math.floor(n / 1000), index: n % 1000 };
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
        id: getVariantId(product.id, index),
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

module.exports = { getVariantId, parseVariantId, effectiveVariants, serializeProduct, serializeCollection };
