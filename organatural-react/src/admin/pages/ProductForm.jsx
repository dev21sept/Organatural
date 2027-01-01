import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { assetUrl } from '../api/client';

const EMPTY = {
  title: '', description: '', categoryId: '', price: '', discountPrice: '',
  sku: '', stock: '', weight: '', length: '', width: '', height: '', status: 'active', sortOrder: '', isBestSeller: false,
};

// Optional numeric/FK fields must not be sent as "" in FormData because the backend
// passes update fields straight to MySQL DECIMAL/INT columns (which reject empty strings).
const OPTIONAL_NUMERIC_FIELDS = new Set([
  'categoryId', 'discountPrice', 'weight', 'length', 'width', 'height',
]);

function toVariantFormRows(list) {
  if (!Array.isArray(list)) return [];
  return list.map((v) => ({
    name: v.name || '',
    price: v.price ?? '',
    discountPrice: v.discountPrice ?? '',
    weight: v.weight ?? '',
    ...(v.variantId ? { variantId: v.variantId } : {}),
  }));
}

export default function ProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [categories, setCategories] = useState([]);
  const [variants, setVariants] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [newImages, setNewImages] = useState([]);
  const [existingVideo, setExistingVideo] = useState(null);
  const [newVideo, setNewVideo] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedPopup, setSavedPopup] = useState(null);

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data));
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/products/${id}`).then((res) => {
      const p = res.data;
      setForm({
        title: p.title || '', description: p.description || '', categoryId: p.categoryId || '',
        price: p.price || '', discountPrice: p.discountPrice || '', sku: p.sku || '',
        stock: p.stock ?? '', weight: p.weight || '', length: p.length || '',
        width: p.width || '', height: p.height || '', status: p.status || 'active',
        sortOrder: p.sortOrder ?? '',
        isBestSeller: Boolean(p.isBestSeller ?? (p.slug === 'dryfruits-mix-no-preservatives')),
      });
      setVariants(toVariantFormRows(p.variants));
      setExistingImages(p.images || []);
      setExistingVideo(p.video || null);
    });
  }, [id, isEdit]);

  const handleChange = (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm({ ...form, [e.target.name]: val });
  };

  const updateVariant = (idx, key, value) =>
    setVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, [key]: value } : v)));
  const addVariant = () => setVariants((prev) => [...prev, { name: '', price: '', discountPrice: '', weight: '' }]);
  const removeVariant = (idx) => setVariants((prev) => prev.filter((_, i) => i !== idx));
  const moveVariant = (idx, delta) =>
    setVariants((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    setNewImages((prev) => [...prev, ...files]);
    e.target.value = '';
  };

  const removeNewImage = (idx) => setNewImages((prev) => prev.filter((_, i) => i !== idx));

  const removeExistingImage = async (imageId) => {
    await api.delete(`/products/images/${imageId}`);
    setExistingImages((prev) => prev.filter((img) => img.id !== imageId));
  };

  const handleVideoSelect = (e) => {
    const file = e.target.files[0];
    if (file) setNewVideo(file);
    e.target.value = '';
  };

  const removeExistingVideo = async () => {
    if (isEdit) await api.delete(`/products/${id}/video`);
    setExistingVideo(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        const trimmed = String(value ?? '').trim();
        if (OPTIONAL_NUMERIC_FIELDS.has(key) && trimmed === '') return;
        if (key === 'stock' && trimmed === '') {
          fd.append(key, '0');
          return;
        }
        fd.append(key, value ?? '');
      });
      fd.append('variants', JSON.stringify(variants));
      newImages.forEach((file) => fd.append('images', file));
      if (newVideo) fd.append('video', newVideo);

      const savedRes = isEdit
        ? await api.put(`/products/${id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
        : await api.post('/products', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (isEdit && Array.isArray(savedRes.data?.variants)) {
        setVariants(toVariantFormRows(savedRes.data.variants));
      }
      setSavedPopup({
        title: isEdit ? 'Product Updated!' : 'Product Saved!',
        message: `${form.title || 'Product'} has been ${isEdit ? 'updated' : 'added'} successfully.`,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="toolbar">
        <h2 style={{ margin: 0 }}>{isEdit ? 'Edit Product' : 'Add Product'}</h2>
      </div>

      {error && <div className="error-text">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="grid-2">
          <div className="card card-pad">
            <h3 className="section-title">Basic Information</h3>
            <div className="form-row">
              <label>Title</label>
              <input name="title" value={form.title} onChange={handleChange} required />
            </div>
            <div className="form-row">
              <label>Description</label>
              <textarea name="description" rows={5} value={form.description} onChange={handleChange} />
            </div>
            <div className="form-row">
              <label>Category</label>
              <select name="categoryId" value={form.categoryId} onChange={handleChange}>
                <option value="">— Select category —</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            <h3 className="section-title" style={{ marginTop: 24 }}>Pricing</h3>
            <div className="form-grid">
              <div className="form-row">
                <label>Price (₹)</label>
                <input type="number" step="0.01" name="price" value={form.price} onChange={handleChange} required />
              </div>
              <div className="form-row">
                <label>Discount Price (₹)</label>
                <input type="number" step="0.01" name="discountPrice" value={form.discountPrice} onChange={handleChange} placeholder="Optional" />
              </div>
            </div>

            <h3 className="section-title" style={{ marginTop: 24 }}>Size / Pack Variants</h3>
            <p style={{ fontSize: 13, color: '#777', margin: '0 0 10px' }}>
              Optional. e.g. 400g and 800g. When added, customers pick one and its price is used.
            </p>
            {variants.map((v, idx) => (
              <div key={idx} className="variant-row">
                <input placeholder="Name (400g)" value={v.name} onChange={(e) => updateVariant(idx, 'name', e.target.value)} />
                <input type="number" step="0.01" placeholder="MRP ₹" value={v.price} onChange={(e) => updateVariant(idx, 'price', e.target.value)} />
                <input type="number" step="0.01" placeholder="Sale ₹" value={v.discountPrice} onChange={(e) => updateVariant(idx, 'discountPrice', e.target.value)} />
                <input type="number" placeholder="Grams" value={v.weight} onChange={(e) => updateVariant(idx, 'weight', e.target.value)} />
                <div className="variant-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-icon"
                    onClick={() => moveVariant(idx, -1)}
                    disabled={idx === 0}
                    title="Move up"
                    aria-label="Move variant up"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-icon"
                    onClick={() => moveVariant(idx, 1)}
                    disabled={idx === variants.length - 1}
                    title="Move down"
                    aria-label="Move variant down"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-icon"
                    onClick={() => removeVariant(idx)}
                    title="Remove variant"
                    aria-label="Remove variant"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
            <button type="button" className="btn btn-outline" onClick={addVariant}>+ Add variant</button>

            <h3 className="section-title" style={{ marginTop: 24 }}>Shipping Details</h3>
            <div className="form-grid">
              <div className="form-row">
                <label>Weight (grams)</label>
                <input type="number" step="0.01" name="weight" value={form.weight} onChange={handleChange} />
              </div>
              <div className="form-row">
                <label>Stock Quantity</label>
                <input type="number" name="stock" value={form.stock} onChange={handleChange} />
              </div>
              <div className="form-row">
                <label>Length (cm)</label>
                <input type="number" step="0.01" name="length" value={form.length} onChange={handleChange} />
              </div>
              <div className="form-row">
                <label>Width (cm)</label>
                <input type="number" step="0.01" name="width" value={form.width} onChange={handleChange} />
              </div>
              <div className="form-row">
                <label>Height (cm)</label>
                <input type="number" step="0.01" name="height" value={form.height} onChange={handleChange} />
              </div>
              <div className="form-row">
                <label>SKU</label>
                <input name="sku" value={form.sku} onChange={handleChange} />
              </div>
            </div>
          </div>

          <div>
            <div className="card card-pad">
              <h3 className="section-title">Status &amp; Display Order</h3>
              <div className="form-row">
                <label>Status</label>
                <select name="status" value={form.status} onChange={handleChange}>
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div className="form-row">
                <label>Serial / Display Order</label>
                <input
                  type="number"
                  min="1"
                  name="sortOrder"
                  value={form.sortOrder}
                  onChange={handleChange}
                  placeholder="1, 2, 3… (optional)"
                />
                <small style={{ color: '#777', display: 'block', marginTop: 4 }}>
                  Products with 1, 2, 3… appear in that exact order on the store.
                </small>
              </div>
              <div className="form-row" style={{ marginTop: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 500 }}>
                  <input
                    type="checkbox"
                    name="isBestSeller"
                    checked={Boolean(form.isBestSeller)}
                    onChange={handleChange}
                    style={{ width: 16, height: 16, margin: 0 }}
                  />
                  Show “Best seller” badge on card
                </label>
              </div>
            </div>

            <div className="card card-pad" style={{ marginTop: 18 }}>
              <h3 className="section-title">Images</h3>
              <div className="image-upload-grid">
                {existingImages.map((img) => (
                  <div className="image-thumb" key={img.id}>
                    <img src={assetUrl(img.url)} alt="" />
                    <button type="button" className="remove-btn" onClick={() => removeExistingImage(img.id)}>×</button>
                  </div>
                ))}
                {newImages.map((file, idx) => (
                  <div className="image-thumb" key={idx}>
                    <img src={URL.createObjectURL(file)} alt="" />
                    <button type="button" className="remove-btn" onClick={() => removeNewImage(idx)}>×</button>
                  </div>
                ))}
                <label className="upload-box">
                  +
                  <input type="file" accept="image/*" multiple hidden onChange={handleFileSelect} />
                </label>
              </div>
            </div>

            <div className="card card-pad" style={{ marginTop: 18 }}>
              <h3 className="section-title">Product Video</h3>
              <p style={{ fontSize: 13, color: '#777', margin: '0 0 10px' }}>
                Optional. Plays floating on the product page (muted, with an unmute button). Max 60MB.
              </p>
              {newVideo ? (
                <div>
                  <video src={URL.createObjectURL(newVideo)} controls style={{ width: '100%', borderRadius: 8, maxHeight: 220 }} />
                  <button type="button" className="btn btn-outline btn-sm" style={{ marginTop: 8 }} onClick={() => setNewVideo(null)}>
                    Remove selected video
                  </button>
                </div>
              ) : existingVideo ? (
                <div>
                  <video src={assetUrl(existingVideo)} controls style={{ width: '100%', borderRadius: 8, maxHeight: 220 }} />
                  <button type="button" className="btn btn-outline btn-sm" style={{ marginTop: 8 }} onClick={removeExistingVideo}>
                    Remove video
                  </button>
                </div>
              ) : (
                <label className="upload-box" style={{ width: '100%', height: 64, fontSize: 14, gap: 6 }}>
                  + Add video
                  <input type="file" accept="video/mp4,video/webm,video/quicktime" hidden onChange={handleVideoSelect} />
                </label>
              )}
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 18 }} disabled={saving}>
              {saving ? 'Saving…' : isEdit ? 'Update Product' : 'Create Product'}
            </button>
            <button type="button" className="btn btn-outline" style={{ width: '100%', marginTop: 10 }} onClick={() => navigate('/admin/products')}>
              Cancel
            </button>
          </div>
        </div>
      </form>

      {savedPopup && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="product-saved-title">
          <div className="modal admin-success-modal">
            <div className="success-icon-ring" aria-hidden="true">✓</div>
            <h3 id="product-saved-title">{savedPopup.title}</h3>
            <p>{savedPopup.message}</p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setSavedPopup(null);
                  if (!isEdit) {
                    setForm(EMPTY);
                    setVariants([]);
                    setNewImages([]);
                    setNewVideo(null);
                  }
                }}
              >
                {isEdit ? 'Keep Editing' : 'Add Another'}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigate('/admin/products')}
              >
                View Products
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
