export function GiftBoxIcon() {
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Ribbon bow */}
      <path d="M16 9 C12 4 8 5.5 10.5 9.5 C12 11 16 10 16 9 Z" fill="#FBBF24" stroke="#B45309" strokeWidth="1" />
      <path d="M16 9 C20 4 24 5.5 21.5 9.5 C20 11 16 10 16 9 Z" fill="#FBBF24" stroke="#B45309" strokeWidth="1" />
      {/* Lid */}
      <rect x="5" y="9" width="22" height="5" rx="1.5" fill="#DC2626" stroke="#991B1B" strokeWidth="1" />
      {/* Box body */}
      <rect x="6.5" y="14" width="19" height="13" rx="2" fill="#EF4444" stroke="#991B1B" strokeWidth="1" />
      {/* Vertical & horizontal gold ribbon */}
      <rect x="14.2" y="9" width="3.6" height="18" fill="#FBBF24" />
      <rect x="6.5" y="19" width="19" height="2.6" fill="#FBBF24" />
      {/* Impact sparkles */}
      <circle cx="4" cy="26" r="1.5" fill="#FDE68A" className="gift-sparkle" />
      <circle cx="28" cy="25" r="1.6" fill="#FBBF24" className="gift-sparkle" />
      <circle cx="16" cy="4" r="1.3" fill="#FFFFFF" className="gift-sparkle" />
    </svg>
  );
}

function SantaSleighSvg() {
  return (
    <svg viewBox="0 0 120 44" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Twinkling stardust trail */}
      <circle cx="8" cy="24" r="1.6" fill="#FDE68A" className="santa-star s1" />
      <circle cx="17" cy="18" r="1.3" fill="#FFFFFF" className="santa-star s2" />
      <circle cx="24" cy="28" r="1.5" fill="#FCD34D" className="santa-star s3" />

      {/* Sleigh runner (gold) */}
      <path
        d="M28 36 C38 36 52 36 62 35 C66 34.5 69 32 69 29"
        stroke="#FBBF24"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M36 31 L36 35 M54 31 L54 35" stroke="#FBBF24" strokeWidth="1.8" strokeLinecap="round" />

      {/* Sleigh body (rich red + gold trim) */}
      <path
        d="M27 21 C27 28 31 32 42 32 L57 32 C62 32 65 28 65 23 L56 23 C54 26 49 26 45 25 L34 21 Z"
        fill="#DC2626"
        stroke="#991B1B"
        strokeWidth="1.2"
      />
      <path d="M28 21 L35 21 L45 25 C49 26 54 26 56 23 L65 23" stroke="#FBBF24" strokeWidth="1.4" strokeLinecap="round" />

      {/* Gift bag inside sleigh */}
      <circle cx="35" cy="19" r="5" fill="#15803D" stroke="#166534" strokeWidth="1" />
      <rect x="38" y="16" width="5" height="5" rx="1" fill="#FBBF24" />

      {/* Santa Claus */}
      <circle cx="48" cy="18" r="5" fill="#DC2626" />
      {/* Face */}
      <circle cx="49.5" cy="12.5" r="3.4" fill="#FDBA74" />
      {/* White beard */}
      <path d="M46.5 13.5 C46.5 17.5 52.5 17.5 52.5 13.5 C51.5 14.5 47.5 14.5 46.5 13.5 Z" fill="#FFFFFF" />
      {/* Santa hat */}
      <path d="M45.5 10.8 C46.5 6.5 52 6 53.5 10.5 Z" fill="#DC2626" />
      <rect x="45.2" y="9.8" width="8.5" height="2.1" rx="1" fill="#FFFFFF" />
      <circle cx="45" cy="8.5" r="1.5" fill="#FFFFFF" />

      {/* Reins */}
      <path d="M53 19 Q70 21 86 19" stroke="#FDE68A" strokeWidth="1" strokeDasharray="2 1.5" />

      {/* Leaping Reindeer */}
      <g className="santa-reindeer">
        {/* Back legs */}
        <path d="M84 26 L77 33 M87 26 L83 34" stroke="#92400E" strokeWidth="2.1" strokeLinecap="round" />
        {/* Front legs */}
        <path d="M97 24 L106 20 M95 26 L104 28" stroke="#92400E" strokeWidth="2.1" strokeLinecap="round" />
        {/* Body */}
        <ellipse cx="91" cy="24" rx="8.5" ry="4.6" transform="rotate(-10 91 24)" fill="#B45309" />
        {/* Neck & Head */}
        <path d="M97 22 L102 15" stroke="#B45309" strokeWidth="4.2" strokeLinecap="round" />
        <ellipse cx="104.5" cy="14" rx="4.4" ry="2.8" transform="rotate(8 104.5 14)" fill="#B45309" />
        {/* Rudolph red nose */}
        <circle cx="109" cy="14.4" r="1.5" fill="#EF4444" />
        {/* Antlers */}
        <path d="M102 11.5 L100 6 M100 8.5 L97.5 7.5 M104 11.5 L105.5 6.5 M105 8.8 L107.5 8" stroke="#FDE68A" strokeWidth="1.2" strokeLinecap="round" />
        {/* Tail */}
        <circle cx="82.5" cy="24" r="1.4" fill="#FEF3C7" />
      </g>
    </svg>
  );
}

export default function FlyingSanta({ direction = 'ltr' }) {
  const isRtl = direction === 'rtl';

  return (
    <div className={`santa-flight-lane ${isRtl ? 'santa-lane-rtl' : 'santa-lane-ltr'}`} aria-hidden="true">
      <div className={`santa-carrier ${isRtl ? 'santa-rtl' : 'santa-ltr'}`}>
        <div className={`santa-sprite ${isRtl ? 'santa-flip' : ''}`}>
          <SantaSleighSvg />
        </div>
      </div>
    </div>
  );
}

// Multi-row Santa flight + per-card gift drop overlay across all product cards.
export function SantaStageOverlay({ flightPlan, cycleKey }) {
  if (!flightPlan || cycleKey === 0) return null;

  return (
    <div key={cycleKey} className="santa-stage-overlay" aria-hidden="true">
      {flightPlan.rows.map((row, idx) => {
        const isRtl = row.direction === 'rtl';
        return (
          <div className="santa-row-lane" style={{ top: `${row.laneTop}px` }} key={row.key || `row-${idx}`}>
            <div
              className={`santa-row-carrier ${isRtl ? 'santa-row-rtl' : 'santa-row-ltr'}`}
              style={{
                animationDuration: `${row.durationMs}ms`,
                animationDelay: `${row.startMs}ms`,
              }}
            >
              <div className={`santa-sprite ${isRtl ? 'santa-flip' : ''}`}>
                <SantaSleighSvg />
              </div>
            </div>
          </div>
        );
      })}

      {flightPlan.drops.map((d) => (
        <div
          key={d.renderKey || d.id}
          className="gift-drop gift-drop-once"
          style={{
            left: `${d.tx}px`,
            top: `${d.dropStartTop}px`,
            animationDelay: `${d.throwAtMs}ms`,
            '--gift-drop-y': `${d.dropY}px`,
          }}
        >
          <GiftBoxIcon />
        </div>
      ))}
    </div>
  );
}
