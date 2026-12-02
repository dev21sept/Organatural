import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { assetUrl } from '../api/client';

export default function Blog() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/blog').then((res) => setPosts(res.data)).finally(() => setLoading(false));
  }, []);

  return (
    <div className="section">
      <div className="section-heading">
        <h2>Our Journal</h2>
        <p>Stories, tips and news from OrgaNatural</p>
      </div>

      {loading && <div className="empty-state">Loading…</div>}
      {!loading && posts.length === 0 && <div className="empty-state">No articles published yet.</div>}

      <div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 28 }}>
        {posts.map((post) => (
          <Link to={`/blog/${post.slug}`} key={post.id} className="product-card">
            <div className="thumb">
              {post.image && <img src={assetUrl(post.image)} alt={post.title} />}
            </div>
            <h3 style={{ fontSize: 17, marginBottom: 8 }}>{post.title}</h3>
            {post.excerpt && <p style={{ color: 'var(--text-muted)', fontSize: 14, lineHeight: 1.5 }}>{post.excerpt}</p>}
          </Link>
        ))}
      </div>
    </div>
  );
}
