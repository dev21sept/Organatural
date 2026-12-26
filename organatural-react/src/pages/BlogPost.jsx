import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { assetUrl } from '../api/client';
import { SUCCESS_STORY } from '../content/successStory';

export default function BlogPost() {
  const { slug } = useParams();
  const isSuccessStory = slug === SUCCESS_STORY.slug;
  const [post, setPost] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (isSuccessStory) return;
    setPost(null);
    setNotFound(false);
    api.get(`/blog/${slug}`)
      .then((res) => setPost(res.data))
      .catch(() => setNotFound(true));
  }, [slug, isSuccessStory]);

  if (isSuccessStory) {
    return (
      <div className="page-width" style={{ maxWidth: 860, paddingTop: 36, paddingBottom: 56 }}>
        <div className="breadcrumb"><Link to="/blog">Our Journey</Link> / Our Success Story</div>
        <div className="journal-article-shell">
          <span className="section-eyebrow">{SUCCESS_STORY.badge}</span>
          <h1 style={{ fontSize: 'clamp(30px, 4vw, 44px)', marginBottom: 12 }}>{SUCCESS_STORY.title}</h1>
          <p className="muted" style={{ marginBottom: 24 }}>
            By {SUCCESS_STORY.author} · {SUCCESS_STORY.publishedLabel}
          </p>

          <div className="journal-article-cover">
            <img src={SUCCESS_STORY.coverImage} alt={SUCCESS_STORY.title} />
          </div>

          <div className="journal-stats-grid" style={{ margin: '24px 0 32px', borderRadius: 16 }}>
            {SUCCESS_STORY.stats.map((s) => (
              <div className="journal-stat" key={s.label}>
                <strong>{s.value}</strong>
                <span>{s.label}</span>
              </div>
            ))}
          </div>

          <div className="journal-timeline">
            {SUCCESS_STORY.chapters.map((ch, idx) => (
              <div className="journal-chapter" key={ch.period}>
                <div className="journal-chapter-marker">
                  <span>{String(idx + 1).padStart(2, '0')}</span>
                </div>
                <div className="journal-chapter-content">
                  <span className="journal-period">{ch.period}</span>
                  <h3>{ch.title}</h3>
                  <p>{ch.body}</p>
                </div>
              </div>
            ))}
          </div>

          <blockquote className="journal-quote" style={{ marginTop: 28 }}>
            <p>{SUCCESS_STORY.quote}</p>
            <footer>— {SUCCESS_STORY.author}</footer>
          </blockquote>

          <div style={{ marginTop: 30, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/collections/all" className="btn btn-primary">Explore Our Products</Link>
            <Link to="/blog" className="btn btn-outline">Back to Journey</Link>
          </div>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="empty-state">
        <h2 style={{ marginBottom: 12 }}>Article not found</h2>
        <Link to="/blog" className="btn btn-primary">Back to Our Journey</Link>
      </div>
    );
  }

  if (!post) return <div className="empty-state">Loading…</div>;

  return (
    <div className="container" style={{ maxWidth: 760, padding: '48px 20px' }}>
      <div className="breadcrumb"><Link to="/blog">Journey</Link> / {post.title}</div>
      <h1 style={{ fontSize: 32, marginBottom: 10 }}>{post.title}</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>
        By {post.author} · {new Date(post.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
      </p>
      {post.image && (
        <div style={{ borderRadius: 'var(--radius-card)', overflow: 'hidden', marginBottom: 28 }}>
          <img src={assetUrl(post.image)} alt={post.title} />
        </div>
      )}
      <div style={{ lineHeight: 1.8, fontSize: 16, whiteSpace: 'pre-line' }}>{post.content}</div>
    </div>
  );
}
