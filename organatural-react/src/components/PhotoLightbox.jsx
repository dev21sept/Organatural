import { useEffect } from 'react';
import { assetUrl } from '../api/client';
import './PhotoLightbox.css';

/** Fullscreen lightbox overlay for inspecting one or more review photos. */
export default function PhotoLightbox({ images = [], index = 0, onIndexChange, onClose }) {
  const total = images.length;
  const safeIndex = total ? Math.max(0, Math.min(index, total - 1)) : 0;

  useEffect(() => {
    if (!total) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' && total > 1) onIndexChange((safeIndex + 1) % total);
      else if (e.key === 'ArrowLeft' && total > 1) onIndexChange((safeIndex - 1 + total) % total);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [total, safeIndex, onIndexChange, onClose]);

  if (!total) return null;

  return (
    <div
      className="photo-lightbox-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Review photo viewer"
      onClick={onClose}
    >
      <div className="photo-lightbox-inner" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="photo-lightbox-close"
          onClick={onClose}
          aria-label="Close photo"
        >
          ×
        </button>

        {total > 1 && (
          <button
            type="button"
            className="photo-lightbox-nav photo-lightbox-prev"
            onClick={() => onIndexChange((safeIndex - 1 + total) % total)}
            aria-label="Previous photo"
          >
            ‹
          </button>
        )}

        <img src={assetUrl(images[safeIndex])} alt={`Review photo ${safeIndex + 1}`} />

        {total > 1 && (
          <>
            <button
              type="button"
              className="photo-lightbox-nav photo-lightbox-next"
              onClick={() => onIndexChange((safeIndex + 1) % total)}
              aria-label="Next photo"
            >
              ›
            </button>
            <div className="photo-lightbox-counter">
              {safeIndex + 1} / {total}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
