import { Fragment, useState } from 'react';
import { ChevronDownIcon } from './Icons';

const EMPHASIS_PATTERN =
  /(\*\*[^*]+\*\*|\b(?:no added sugar|zero added sugar|no preservatives|preservative[- ]free|pure ingredients|homemade care|100% natural|100% homemade|organic jaggery|premium dates|refined sugar[- ]free)\b)/gi;

function renderInlineText(text) {
  return text.split(EMPHASIS_PATTERN).map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (idx % 2 === 1) {
      return <strong key={idx}>{part}</strong>;
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function renderBulletItem(text, key) {
  const dashMatch = text.match(/^(.+?)\s+([—–-])\s+(.+)$/);
  if (dashMatch) {
    return (
      <li key={key}>
        {renderInlineText(dashMatch[1])} {dashMatch[2]} <strong>{dashMatch[3]}</strong>
      </li>
    );
  }
  const colonMatch = text.match(/^([^:]{2,40}):\s+(.+)$/);
  if (colonMatch) {
    return (
      <li key={key}>
        <strong>{colonMatch[1]}:</strong> {renderInlineText(colonMatch[2])}
      </li>
    );
  }
  return <li key={key}>{renderInlineText(text)}</li>;
}

function parseDescriptionBlocks(raw) {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (!lines.length) return [];

  const blocks = [];
  let leadAssigned = false;
  let bulletBuffer = [];

  const flushBullets = () => {
    if (bulletBuffer.length) {
      blocks.push({ type: 'list', items: bulletBuffer });
      bulletBuffer = [];
    }
  };

  for (const line of lines) {
    const bulletMatch = line.match(/^(?:[•✓✔*]|\d+\.)\s*(.+)$|^-\s+(.+)$/);
    if (bulletMatch) {
      leadAssigned = true;
      bulletBuffer.push((bulletMatch[1] || bulletMatch[2]).trim());
      continue;
    }

    flushBullets();

    if (line.endsWith(':') && line.length <= 60) {
      leadAssigned = true;
      blocks.push({ type: 'subheading', text: line });
      continue;
    }

    if (!leadAssigned) {
      leadAssigned = true;
      const splitFirstSentence = line.match(/^(.+?[.!?])(?:\s+|$)([\s\S]*)$/);
      if (splitFirstSentence && splitFirstSentence[2].trim()) {
        blocks.push({ type: 'lead', text: splitFirstSentence[1].trim() });
        blocks.push({ type: 'paragraph', text: splitFirstSentence[2].trim() });
      } else {
        blocks.push({ type: 'lead', text: line });
      }
      continue;
    }

    blocks.push({ type: 'paragraph', text: line });
  }

  flushBullets();
  return blocks;
}

export default function DescriptionAccordion({ description }) {
  const [open, setOpen] = useState(false);
  const blocks = parseDescriptionBlocks(description || '');

  if (!blocks.length) return null;

  return (
    <div className="pd-accordions">
      <div className="pd-acc-item">
        <button
          type="button"
          className="pd-acc-btn pd-desc-acc-btn"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
        >
          <span>Description</span>
          <ChevronDownIcon
            width={18}
            height={18}
            className={`pd-desc-chevron${open ? ' open' : ''}`}
          />
        </button>

        {open && (
          <div className="pd-acc-body pd-desc-formatted">
            {blocks.map((block, idx) => {
              if (block.type === 'lead') {
                return (
                  <p key={idx} className="pd-desc-lead">
                    {block.text}
                  </p>
                );
              }
              if (block.type === 'subheading') {
                return (
                  <p key={idx} className="pd-desc-sub">
                    {block.text}
                  </p>
                );
              }
              if (block.type === 'list') {
                return (
                  <ul key={idx} className="pd-desc-list">
                    {block.items.map((item, itemIdx) => renderBulletItem(item, itemIdx))}
                  </ul>
                );
              }
              return <p key={idx}>{renderInlineText(block.text)}</p>;
            })}
          </div>
        )}
      </div>
    </div>
  );
}
