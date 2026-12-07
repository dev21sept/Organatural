import { useEffect, useState } from 'react';
import api, { assetUrl } from '../api/client';

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = () => api.get('/categories').then((res) => setCategories(res.data));

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', name);
      fd.append('description', description);
      if (image) fd.append('image', image);
      await api.post('/categories', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setShowModal(false);
      setName(''); setDescription(''); setImage(null);
      load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    await api.delete(`/categories/${id}`);
    load();
  };

  return (
    <div>
      <div className="toolbar">
        <h2 style={{ margin: 0 }}>Categories</h2>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Category</button>
      </div>

      <div className="stat-grid">
        {categories.map((c) => (
          <div className="card" key={c.id}>
            <div style={{ height: 120, background: '#f1f1f1', borderRadius: '12px 12px 0 0', overflow: 'hidden' }}>
              {c.image && <img src={assetUrl(c.image)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
            </div>
            <div className="card-pad">
              <strong>{c.name}</strong>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id)}>Delete</button>
              </div>
            </div>
          </div>
        ))}
        {categories.length === 0 && <div className="empty-state">No categories yet.</div>}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>Add Category</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <label>Name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="form-row">
                <label>Description</label>
                <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="form-row">
                <label>Image</label>
                <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
