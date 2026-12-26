import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, SparkleIcon } from '../components/Icons';
import { SUCCESS_STORY } from '../content/successStory';

export default function Blog() {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="section">
      <div className="page-width">
        <div className="section-heading">
          <span className="section-eyebrow">Stories &amp; Milestones</span>
          <h2>Our Journey</h2>
          <p>The real journey, lessons, and healthy living stories behind OrgaNatural</p>
        </div>

        {/* Featured Founder Success Story */}
        <article className="journal-story-card">
          <div className="journal-story-hero">
            <div className="journal-story-intro">
              <div className="journal-badge">
                <SparkleIcon width={14} height={14} />
                {SUCCESS_STORY.badge}
              </div>
              <h1>{SUCCESS_STORY.title}</h1>
              <p className="journal-subtitle">{SUCCESS_STORY.subtitle}</p>

              <div className="journal-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setExpanded((v) => !v)}
                >
                  {expanded ? 'Hide Story Chapters' : 'Read Full Story'}
                </button>
                <Link to={`/blog/${SUCCESS_STORY.slug}`} className="btn btn-outline">
                  Open Full Article <ArrowRightIcon width={15} height={15} />
                </Link>
              </div>
            </div>

            <div className="journal-story-cover">
              <img src={SUCCESS_STORY.coverImage} alt="OrgaNatural Date Bites & Dry Fruits" />
            </div>
          </div>

          {/* Key Milestones Strip */}
          <div className="journal-stats-grid">
            {SUCCESS_STORY.stats.map((s) => (
              <div className="journal-stat" key={s.label}>
                <strong>{s.value}</strong>
                <span>{s.label}</span>
              </div>
            ))}
          </div>

          {expanded && (
            <div className="journal-story-body">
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

              <blockquote className="journal-quote">
                <p>{SUCCESS_STORY.quote}</p>
                <footer>— {SUCCESS_STORY.author} · {SUCCESS_STORY.publishedLabel}</footer>
              </blockquote>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
