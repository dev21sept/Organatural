const base = { width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, 'aria-hidden': true };

export const SearchIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.6-3.6" strokeLinecap="round" /></svg>
);

export const AccountIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" strokeLinecap="round" /></svg>
);

export const CartIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8L5 8Z" strokeLinejoin="round" />
    <path d="M9 10V6a3 3 0 0 1 6 0v4" strokeLinecap="round" />
  </svg>
);

export const HeartIcon = ({ filled = false, ...p }) => (
  <svg
    viewBox="0 0 24 24"
    {...base}
    fill={filled ? 'currentColor' : 'none'}
    {...p}
  >
    <path
      d="M12 20.4s-7-4.5-9.2-8.4C1.2 9.1 2.7 5.5 6.3 4.7c2.2-.5 4.4.4 5.7 2.1 1.3-1.7 3.5-2.6 5.7-2.1 3.6.8 5.1 4.4 3.5 7.3-2.2 3.9-9.2 8.4-9.2 8.4Z"
      strokeLinejoin="round"
    />
  </svg>
);

export const CloseIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" /></svg>
);

export const CheckIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><path d="m5 12 5 5 9-10" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export const ArrowRightIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><path d="M5 12h14m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export const ChevronDownIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export const LeafIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <path d="M19 4C11 4 5 9.5 5 17c0 1 .2 2 .5 3 1-.3 2-.5 3-.5 7.5 0 13-6 13-14 0-.5-.1-1-.5-1.5Z" strokeLinejoin="round" />
    <path d="M5.5 19.5c3-3.5 6.5-6.5 11.5-9.5" strokeLinecap="round" />
  </svg>
);

export const ShieldIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <path d="M12 3 4.5 6.2v5.4c0 5 3.2 8.7 7.5 9.9 4.3-1.2 7.5-4.9 7.5-9.9V6.2L12 3Z" strokeLinejoin="round" />
    <path d="m9 12 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const TruckIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <path d="M3 6h11v10H3V6Zm11 4h4l3 3v3h-7v-6Z" strokeLinejoin="round" />
    <circle cx="7.5" cy="17.5" r="1.8" />
    <circle cx="17.5" cy="17.5" r="1.8" />
  </svg>
);

export const SparkleIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" strokeLinejoin="round" />
  </svg>
);

export const InstagramIcon = (p) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4Zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm4.9-8.9a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2ZM21.9 8a6.6 6.6 0 0 0-1.8-4.1A6.6 6.6 0 0 0 16 2.1C14.4 2 9.6 2 8 2.1a6.6 6.6 0 0 0-4.1 1.8A6.6 6.6 0 0 0 2.1 8C2 9.6 2 14.4 2.1 16a6.6 6.6 0 0 0 1.8 4.1A6.6 6.6 0 0 0 8 21.9c1.6.1 6.4.1 8 0a6.6 6.6 0 0 0 4.1-1.8 6.6 6.6 0 0 0 1.8-4.1c.1-1.6.1-6.4 0-8Zm-2 9.8a3.3 3.3 0 0 1-1.9 1.9c-1.3.5-4.4.4-5.9.4s-4.6.1-5.9-.4a3.3 3.3 0 0 1-1.9-1.9c-.5-1.3-.4-4.4-.4-5.9s-.1-4.6.4-5.9A3.3 3.3 0 0 1 6.1 4.1C7.4 3.6 10.5 3.7 12 3.7s4.6-.1 5.9.4a3.3 3.3 0 0 1 1.9 1.9c.5 1.3.4 4.4.4 5.9s.1 4.6-.4 5.9Z" />
  </svg>
);

export const YoutubeIcon = (p) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.8 15V9l5.8 3-5.8 3Z" />
  </svg>
);

export const WhatsAppIcon = (p) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M20.5 3.5A11.8 11.8 0 0 0 2.2 17.8L.7 23.3l5.6-1.5a11.8 11.8 0 0 0 5.7 1.5h.1a11.8 11.8 0 0 0 8.4-19.8Zm-8.5 17.8a9.8 9.8 0 0 1-5-1.4l-.4-.2-3.3.9.9-3.2-.2-.4a9.8 9.8 0 1 1 8 4.3Zm5.4-7.4c-.3-.2-1.7-.8-2-.9s-.5-.2-.7.1-.8 1-.9 1.1-.3.2-.6 0a8 8 0 0 1-2.4-1.5 9 9 0 0 1-1.7-2c-.2-.3 0-.5.1-.6l.4-.5.3-.5c.1-.2 0-.4 0-.5l-.9-2.2c-.2-.5-.5-.5-.7-.5h-.6a1.1 1.1 0 0 0-.8.4 3.4 3.4 0 0 0-1 2.5 5.9 5.9 0 0 0 1.2 3.1 13.4 13.4 0 0 0 5.1 4.6 17 17 0 0 0 1.7.6 4.1 4.1 0 0 0 1.9.1 3.1 3.1 0 0 0 2-1.4 2.5 2.5 0 0 0 .2-1.4c-.1-.2-.3-.3-.6-.4Z" />
  </svg>
);

export const MenuIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}><path d="M3 6h18M3 12h18M3 18h18" strokeLinecap="round" /></svg>
);

export const HomeIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5Z" strokeLinejoin="round" />
  </svg>
);

export const ShopIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <rect x="3" y="3" width="8" height="8" rx="2" />
    <rect x="13" y="3" width="8" height="8" rx="2" />
    <rect x="3" y="13" width="8" height="8" rx="2" />
    <rect x="13" y="13" width="8" height="8" rx="2" />
  </svg>
);

export const CircleCheckIcon = (p) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" {...p}>
    <circle cx="10" cy="10" r="10" fill="#986842" />
    <path d="m6.2 10.2 2.4 2.4 5.2-5.2" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function GiftDiscountBadge({ discountPct, packed = false, justOpened = false }) {
  return (
    <span
      className={`badge badge-gift ${packed ? 'badge-gift-packed' : ''} ${justOpened ? 'badge-gift-pop' : ''}`}
      aria-label={packed ? `${discountPct}% off gift waiting` : `${discountPct}% off`}
    >
      <span className="gift-badge-bow" aria-hidden="true">
        <svg viewBox="0 0 28 14" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M14 10 C8 2 2 4.5 4.5 10 C6.5 13 11.5 12 14 10 Z" fill="#FBBF24" stroke="#B45309" strokeWidth="1" />
          <path d="M14 10 C20 2 26 4.5 23.5 10 C21.5 13 16.5 12 14 10 Z" fill="#FBBF24" stroke="#B45309" strokeWidth="1" />
          <circle cx="14" cy="10" r="2.6" fill="#FDE68A" stroke="#B45309" strokeWidth="1" />
        </svg>
      </span>
      <span className="gift-badge-ribbon" aria-hidden="true" />
      {packed ? (
        <span className="gift-badge-ribbon-h" aria-hidden="true" />
      ) : (
        <span className="gift-badge-text">{discountPct}% OFF</span>
      )}
    </span>
  );
}
