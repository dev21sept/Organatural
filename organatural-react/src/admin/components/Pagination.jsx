import { useId } from 'react';

const PAGE_SIZE_OPTIONS = [10, 20, 50];

// Collapses a long run of pages into first/last + a window around the current page,
// with "…" for the gaps — e.g. 1 … 6 7 [8] 9 10 … 29 instead of printing 29 buttons.
function getPageList(current, total) {
  const delta = 1;
  const pages = [];
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) pages.push(i);
  }
  const withDots = [];
  let last = 0;
  for (const p of pages) {
    if (last) {
      if (p - last === 2) withDots.push(last + 1);
      else if (p - last > 2) withDots.push('…');
    }
    withDots.push(p);
    last = p;
  }
  return withDots;
}

export default function Pagination({
  page, totalPages, onPageChange, limit, onLimitChange, total, pageSizeOptions = PAGE_SIZE_OPTIONS,
}) {
  const selectId = useId();
  if (totalPages <= 1 && !onLimitChange) return null;

  return (
    <div className="pagination">
      {onLimitChange && (
        <label className="pagination-size" htmlFor={selectId}>
          Show
          <select id={selectId} value={limit} onChange={(e) => onLimitChange(Number(e.target.value))}>
            {pageSizeOptions.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          per page{typeof total === 'number' ? ` · ${total} total` : ''}
        </label>
      )}

      {totalPages > 1 && (
        <div className="pagination-pages">
          <button disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="Previous page">‹</button>
          {getPageList(page, totalPages).map((p, i) => (
            p === '…'
              ? <span key={`dots-${i}`} className="pagination-dots">…</span>
              : <button key={p} className={p === page ? 'active' : ''} onClick={() => onPageChange(p)}>{p}</button>
          ))}
          <button disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} aria-label="Next page">›</button>
        </div>
      )}
    </div>
  );
}
