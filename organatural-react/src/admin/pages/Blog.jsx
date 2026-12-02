import { useEffect, useState } from 'react';
import api, { assetUrl } from '../api/client';

const EMPTY = { title: '', excerpt: '', content: '', author: 'OrgaNatural Team', status: 'published' };

export default function Blog() {
  const [posts, setPosts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [image, setImage] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = () => api.get('/blog', { params: { all: 1 } }).then((res) => setPosts(res.data));

  useEffect(() => { load(); }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (image) fd.append('image', image);
      await api.post('/blog', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setShowModal(false);
      setForm(EMPTY);
      setImage(null);
      load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this article?')) return;
    await api.delete(`/blog/${id}`);
    load();
  };

  return (
    <div>
      <div className="toolbar">
        <h2 style={{ margin: 0 }}>Blog</h2>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Article</button>
      </div>

      <div className="card">
        <table>
          <thead><tr><th>Title</th><th>Author</th><th>Status</th><th>Date</th><th></th></tr></thead>
          <tbody>
            {posts.length === 0 && <tr><td colSpan={5} className="empty-state">No articles yet</td></tr>}
            {posts.map((p) => (
              <tr key={p.id}>
                <td style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 6, overflow: 'hidden', background: '#f1f1f1' }}>
                    {p.image && <img src={assetUrl(p.image)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                  </div>
                  {p.title}
                </td>
                <td>{p.author}</td>
                <td><span className={`badge badge-${p.status === 'published' ? 'active' : 'draft'}`}>{p.status}</span></td>
                <td>{new Date(p.createdAt).toLocaleDateString('en-IN')}</td>
                <td><button className="btn btn-danger btn-sm" onClick={() => handleDelete(p.id)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" style={{ width: 520 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>New Article</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <label>Title</label>
                <input name="title" value={form.title} onChange={handleChange} required />
              </div>
              <div className="form-row">
                <label>Excerpt</label>
                <input name="excerpt" value={form.excerpt} onChange={handleChange} />
              </div>
              <div className="form-row">
                <label>Content</label>
                <textarea name="content" rows={6} value={form.content} onChange={handleChange} required />
              </div>
              <div className="form-row">
                <label>Cover Image</label>
                <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} />
              </div>
              <div className="form-row">
                <label>Status</label>
                <select name="status" value={form.status} onChange={handleChange}>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Publish'}</button>
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
