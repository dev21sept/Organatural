import { Fragment } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PAGES } from '../content/pages';
import NotFound from './NotFound';

const LINKS = {
  refund: { to: '/pages/refund-cancellations', label: 'Refund Policy' },
  privacy: { to: '/policies/privacy-policy', label: 'Privacy Policy' },
};

function RichText({ text }) {
  return text.split(/(\{\{\w+\}\}|\n)/).map((part, i) => {
    if (part === '\n') return <br key={i} />;
    const m = part.match(/^\{\{(\w+)\}\}$/);
    if (m && LINKS[m[1]]) return <Link key={i} to={LINKS[m[1]].to} className="text-link">{LINKS[m[1]].label}</Link>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export default function StaticPage({ pageKey }) {
  const params = useParams();
  const page = PAGES[pageKey || params.handle];
  if (!page) return <NotFound />;

  return (
    <div className="section">
      <div className="page-width page-narrow">
        <article className="policy-card rte">
          <span className="section-eyebrow">OrgaNatural Policies</span>
          <h1 className="page-title">{page.title}</h1>
          {page.blocks.map(([type, content], i) => {
            if (type === 'h') return <h2 key={i}>{content}</h2>;
            if (type === 'ul') return <ul key={i}>{content.map((li, j) => <li key={j}><RichText text={li} /></li>)}</ul>;
            return <p key={i}><RichText text={content} /></p>;
          })}
        </article>
      </div>
    </div>
  );
}
