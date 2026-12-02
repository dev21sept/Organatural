import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { assetUrl } from '../api/client';

export default function BlogPost() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);

  useEffect(() => {
    setPost(null);
    api.get(`/blog/${slug}`).then((res) => setPost(res.data));
  }, [slug]);

  if (!post) return <div className="empty-state">Loading…</div>;

  return (
    <div className="container" style={{ maxWidth: 760, padding: '48px 20px' }}>
      <div className="breadcrumb"><Link to="/blog">Journal</Link> / {post.title}</div>
      <h1 style={{ fontSize: 32, marginBottom: 10 }}>{post.title}</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>
        By {post.author} · {new Date(post.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
      </p>
      {post.image && (
        <div style={{ borderRadius: 'var(--radius)', overflow: 'hidden', marginBottom: 28 }}>
          <img src={assetUrl(post.image)} alt={post.title} />
        </div>
      )}
      <div style={{ lineHeight: 1.8, fontSize: 16, whiteSpace: 'pre-line' }}>{post.content}</div>
    </div>
  );
}
