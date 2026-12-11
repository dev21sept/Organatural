import { useRef, useState } from 'react';
import { assetUrl } from '../api/client';

// Small floating player shown bottom-right on a product page, for the per-product video
// uploaded in Admin > Products > (edit product) > Product Video. Starts muted so browsers
// allow autoplay; the speaker button lets the shopper turn sound on.
export default function FloatingProductVideo({ src }) {
  const videoRef = useRef(null);
  const [muted, setMuted] = useState(true);

  if (!src) return null;

  const toggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setMuted(el.muted);
  };

  return (
    <div className="floating-product-video">
      <video
        ref={videoRef}
        src={assetUrl(src)}
        autoPlay
        muted
        loop
        playsInline
      />
      <button
        type="button"
        className="floating-product-video__mute"
        onClick={toggleMute}
        aria-label={muted ? 'Unmute video' : 'Mute video'}
      >
        {muted ? '🔇' : '🔊'}
      </button>
    </div>
  );
}
