import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { assetUrl } from '../api/client';
import { isVideoUrl } from '../../utils/media';

const EMPTY = {
  title: '', description: '', categoryId: '', price: '', discountPrice: '',
  sku: '', stock: '', weight: '', length: '', width: '', height: '', status: 'active',
};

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
  const [uploadPct, setUploadPct] = useState(0);
  const [error, setError] = useState('');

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
      });
      setVariants(Array.isArray(p.variants) ? p.variants.map((v) => ({
        name: v.name || '', price: v.price ?? '', discountPrice: v.discountPrice ?? '', weight: v.weight ?? '',
      })) : []);
      setExistingImages(p.images || []);
      setExistingVideo(p.video || null);
    });
  }, [id, isEdit]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const updateVariant = (idx, key, value) =>
    setVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, [key]: value } : v)));
  const addVariant = () => setVariants((prev) => [...prev, { name: '', price: '', discountPrice: '', weight: '' }]);
  const removeVariant = (idx) => setVariants((prev) => prev.filter((_, i) => i !== idx));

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
    setUploadPct(0);
    setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([key, value]) => fd.append(key, value ?? ''));
      fd.append('variants', JSON.stringify(variants));
      newImages.forEach((file) => fd.append('images', file));
      if (newVideo) fd.append('video', newVideo);

      const config = {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) setUploadPct(Math.round((evt.loaded / evt.total) * 100));
        },
      };

      if (isEdit) {
        await api.put(`/products/${id}`, fd, config);
      } else {
        await api.post('/products', fd, config);
      }
      navigate('/admin/products');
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
              <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr auto', gap: 8, marginBottom: 8 }}>
                <input placeholder="Name (400g)" value={v.name} onChange={(e) => updateVariant(idx, 'name', e.target.value)} />
                <input type="number" step="0.01" placeholder="MRP ₹" value={v.price} onChange={(e) => updateVariant(idx, 'price', e.target.value)} />
                <input type="number" step="0.01" placeholder="Sale ₹" value={v.discountPrice} onChange={(e) => updateVariant(idx, 'discountPrice', e.target.value)} />
                <input type="number" placeholder="Grams" value={v.weight} onChange={(e) => updateVariant(idx, 'weight', e.target.value)} />
                <button type="button" className="btn btn-outline" onClick={() => removeVariant(idx)}>×</button>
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
              <h3 className="section-title">Status</h3>
              <div className="form-row">
                <select name="status" value={form.status} onChange={handleChange}>
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            <div className="card card-pad" style={{ marginTop: 18 }}>
              <h3 className="section-title">Images &amp; Videos</h3>
              <p style={{ fontSize: 13, color: '#777', margin: '0 0 10px' }}>
                The gallery shown on the product page. You can mix in short video clips here too
                (e.g. a testimonial) — they'll play inline where photos normally show.
              </p>
              <div className="image-upload-grid">
                {existingImages.map((img) => (
                  <div className="image-thumb" key={img.id}>
                    {isVideoUrl(img.url) ? <video src={assetUrl(img.url)} muted /> : <img src={assetUrl(img.url)} alt="" />}
                    <button type="button" className="remove-btn" onClick={() => removeExistingImage(img.id)}>×</button>
                  </div>
                ))}
                {newImages.map((file, idx) => (
                  <div className="image-thumb" key={idx}>
                    {file.type.startsWith('video/')
                      ? <video src={URL.createObjectURL(file)} muted />
                      : <img src={URL.createObjectURL(file)} alt="" />}
                    <button type="button" className="remove-btn" onClick={() => removeNewImage(idx)}>×</button>
                  </div>
                ))}
                <label className="upload-box">
                  +
                  <input type="file" accept="image/*,video/*" multiple hidden onChange={handleFileSelect} />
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
              {saving ? `Uploading… ${uploadPct}%` : isEdit ? 'Update Product' : 'Create Product'}
            </button>
            {saving && (newVideo || newImages.some((f) => f.type.startsWith('video/'))) && (
              <p style={{ fontSize: 12, color: '#999', marginTop: 6, textAlign: 'center' }}>
                Videos can take a while to upload on this hosting plan — this isn't stuck, just wait for it to reach 100%.
              </p>
            )}
            <button type="button" className="btn btn-outline" style={{ width: '100%', marginTop: 10 }} onClick={() => navigate('/admin/products')}>
              Cancel
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
