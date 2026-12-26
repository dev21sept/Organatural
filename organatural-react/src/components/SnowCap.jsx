import { useEffect, useRef, useState } from 'react';

const STEP = 4; // px per brush column
const BRUSH_RADIUS = 38;
const REGROW_DELAY_MS = 2400;

// Shared singleton pointer/touch dispatcher so 10+ SnowCap mounts don't attach
// 10 separate window listeners or thrash layout on every mousemove pixel.
const registeredBrushers = new Set();
let pendingClientX = null;
let pendingClientY = null;
let pendingRaf = 0;

function flushPointerBrush() {
  pendingRaf = 0;
  if (pendingClientX === null || pendingClientY === null) return;
  const cx = pendingClientX;
  const cy = pendingClientY;
  registeredBrushers.forEach((fn) => fn(cx, cy));
}

function scheduleBrush(clientX, clientY) {
  pendingClientX = clientX;
  pendingClientY = clientY;
  if (!pendingRaf) {
    pendingRaf = window.requestAnimationFrame(flushPointerBrush);
  }
}

let listenersAttached = false;
const onGlobalPointerMove = (e) => scheduleBrush(e.clientX, e.clientY);
const onGlobalTouchMove = (e) => {
  const t = e.touches?.[0];
  if (t) scheduleBrush(t.clientX, t.clientY);
};

function registerBrusher(fn) {
  registeredBrushers.add(fn);
  if (!listenersAttached && typeof window !== 'undefined') {
    listenersAttached = true;
    window.addEventListener('pointermove', onGlobalPointerMove, { passive: true });
    window.addEventListener('touchstart', onGlobalTouchMove, { passive: true });
    window.addEventListener('touchmove', onGlobalTouchMove, { passive: true });
  }
  return () => {
    registeredBrushers.delete(fn);
    if (registeredBrushers.size === 0 && listenersAttached && typeof window !== 'undefined') {
      listenersAttached = false;
      if (pendingRaf) {
        window.cancelAnimationFrame(pendingRaf);
        pendingRaf = 0;
      }
      window.removeEventListener('pointermove', onGlobalPointerMove);
      window.removeEventListener('touchstart', onGlobalTouchMove);
      window.removeEventListener('touchmove', onGlobalTouchMove);
    }
  };
}

let cachedBrushStamp = null;
function getBrushStamp() {
  if (cachedBrushStamp) return cachedBrushStamp;
  const size = 64;
  const stamp = document.createElement('canvas');
  stamp.width = size;
  stamp.height = size;
  const sctx = stamp.getContext('2d');
  if (sctx) {
    const half = size / 2;
    const grad = sctx.createRadialGradient(half, half, 2, half, half, half);
    grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, size, size);
  }
  cachedBrushStamp = stamp;
  return stamp;
}

function buildSnowBuffer(width, height, dpr) {
  const buf = document.createElement('canvas');
  buf.width = Math.max(1, Math.floor(width * dpr));
  buf.height = Math.max(1, Math.floor(height * dpr));
  const bctx = buf.getContext('2d');
  if (!bctx) return buf;

  bctx.setTransform(dpr, 0, 0, dpr * (height / 36), 0, 0);

  const bumps = [];
  const step = 16;
  for (let x = 0; x <= width + step; x += step) {
    const y = 6.5 + Math.sin(x * 0.07) * 2.2 + Math.cos(x * 0.15) * 1.3;
    bumps.push([x, y]);
  }

  const drips = [];
  const dripSpacing = width < 450 ? 44 : 64;
  for (let x = 22; x < width - 16; x += dripSpacing) {
    const offset = ((x * 17) % 13) - 6;
    const len = 11 + ((x * 13) % 8);
    drips.push({ x: x + offset, len });
  }

  const drawShape = () => {
    bctx.beginPath();
    bctx.moveTo(2, 15);
    bctx.quadraticCurveTo(6, 7, bumps[0][0], bumps[0][1]);
    for (let i = 1; i < bumps.length; i += 1) {
      const [px, py] = bumps[i - 1];
      const [cx, cy] = bumps[i];
      bctx.quadraticCurveTo(px, py, (px + cx) / 2, (py + cy) / 2);
    }
    bctx.lineTo(width - 2, 15);

    for (let i = drips.length - 1; i >= 0; i -= 1) {
      const d = drips[i];
      bctx.lineTo(d.x + 5.5, 15);
      bctx.bezierCurveTo(d.x + 5, 15 + d.len, d.x - 5, 15 + d.len, d.x - 5.5, 15);
    }
    bctx.closePath();
  };

  bctx.save();
  bctx.shadowColor = 'rgba(130, 182, 232, 0.72)';
  bctx.shadowBlur = 4;
  bctx.shadowOffsetY = 2;
  drawShape();
  bctx.fillStyle = '#ffffff';
  bctx.fill();
  bctx.restore();

  drawShape();
  bctx.lineWidth = 1.4;
  bctx.strokeStyle = '#c5e0f8';
  bctx.stroke();

  return buf;
}

export default function SnowCap({ className = '', style }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const brushStamp = getBrushStamp();
    let width = 0;
    let height = 0;
    let dpr = 1;
    let snowBuffer = null;
    let clearAmounts = new Float32Array(0);
    let lastTouchedAt = new Float64Array(0);
    let particles = [];
    let animId = 0;
    let running = false;
    let isVisible = true;

    const drawFrame = (now) => {
      if (width <= 0 || height <= 0) {
        running = false;
        return;
      }
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);
      if (snowBuffer) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(snowBuffer, 0, 0, width, height);
      }

      let anyActive = false;
      ctx.globalCompositeOperation = 'destination-out';
      const eraseW = height * 1.4;

      for (let i = 0; i < clearAmounts.length; i += 1) {
        const amt = clearAmounts[i];
        if (amt <= 0.005) {
          clearAmounts[i] = 0;
          continue;
        }
        anyActive = true;
        ctx.globalAlpha = Math.min(1, amt);
        ctx.drawImage(brushStamp, i * STEP + STEP / 2 - eraseW / 2, -height * 0.2, eraseW, eraseW);

        if (now - lastTouchedAt[i] > REGROW_DELAY_MS) {
          clearAmounts[i] = Math.max(0, amt - 0.022);
        }
      }

      ctx.globalCompositeOperation = 'source-over';
      const nextParticles = [];
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.alpha -= 0.036;
        if (p.alpha > 0.02 && p.y < height + 12) {
          anyActive = true;
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          nextParticles.push(p);
        }
      }
      ctx.globalAlpha = 1;
      particles = nextParticles;

      if (anyActive) {
        animId = window.requestAnimationFrame(drawFrame);
      } else {
        running = false;
      }
    };

    const ensureLoop = () => {
      if (!running) {
        running = true;
        animId = window.requestAnimationFrame(drawFrame);
      }
    };

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      if (Math.abs(rect.width - width) < 1 && Math.abs(rect.height - height) < 1) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      snowBuffer = buildSnowBuffer(width, height, dpr);
      const cols = Math.ceil(width / STEP) + 1;
      clearAmounts = new Float32Array(cols);
      lastTouchedAt = new Float64Array(cols);
      drawFrame(performance.now());
    };

    const brushAt = (clientX, clientY) => {
      if (!isVisible || width <= 0 || height <= 0) return;
      const rect = wrap.getBoundingClientRect();
      if (
        clientX < rect.left - 10
        || clientX > rect.right + 10
        || clientY < rect.top - 12
        || clientY > rect.bottom + 12
      ) {
        return;
      }

      const localX = clientX - rect.left;
      const now = performance.now();
      const startCol = Math.max(0, Math.floor((localX - BRUSH_RADIUS) / STEP));
      const endCol = Math.min(clearAmounts.length - 1, Math.ceil((localX + BRUSH_RADIUS) / STEP));

      let brushedFresh = false;
      for (let i = startCol; i <= endCol; i += 1) {
        const colX = i * STEP + STEP / 2;
        const dist = Math.abs(colX - localX);
        if (dist <= BRUSH_RADIUS) {
          const strength = 1 - (dist / BRUSH_RADIUS) * 0.45;
          if (clearAmounts[i] < 0.4) brushedFresh = true;
          clearAmounts[i] = Math.min(1, Math.max(clearAmounts[i], strength));
          lastTouchedAt[i] = now;
        }
      }

      if (brushedFresh && particles.length < 32) {
        for (let k = 0; k < 2; k += 1) {
          particles.push({
            x: localX + (Math.random() - 0.5) * 20,
            y: Math.min(height - 6, Math.max(4, clientY - rect.top)),
            vx: (Math.random() - 0.5) * 1.4,
            vy: 0.4 + Math.random() * 1.1,
            r: 1.4 + Math.random() * 1.8,
            alpha: 0.9,
          });
        }
      }

      ensureLoop();
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(wrap);
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          ([entry]) => {
            isVisible = entry.isIntersecting;
          },
          { rootMargin: '120px 0px' }
        )
      : null;
    io?.observe(wrap);
    document.fonts?.ready?.then(resize).catch(() => {});
    const unregisterBrusher = registerBrusher(brushAt);

    return () => {
      ro?.disconnect();
      io?.disconnect();
      window.cancelAnimationFrame(animId);
      unregisterBrusher();
    };
  }, []);

  return (
    <div ref={wrapRef} className={`snow-cap ${className}`} style={style} aria-hidden="true">
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
    </div>
  );
}

export function SnowHeading({ as: Tag = 'h2', className = '', style, children }) {
  const wrapRef = useRef(null);
  const textRef = useRef(null);
  const [box, setBox] = useState(null);

  useEffect(() => {
    let rafId = 0;
    const measure = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        const wrap = wrapRef.current;
        const textEl = textRef.current;
        if (!wrap || !textEl) return;

        const wrapRect = wrap.getBoundingClientRect();
        if (wrapRect.width <= 0) return;

        const range = document.createRange();
        range.selectNodeContents(textEl);
        const rects = Array.from(range.getClientRects()).filter((r) => r.width > 1 && r.height > 1);
        if (rects.length === 0) return;

        const firstTop = rects[0].top;
        const lineRects = rects.filter((r) => Math.abs(r.top - firstTop) < 8);
        const minLeft = Math.min(...lineRects.map((r) => r.left));
        const maxRight = Math.max(...lineRects.map((r) => r.right));

        setBox({
          left: Math.round(minLeft - wrapRect.left - 3),
          width: Math.round(maxRight - minLeft + 6),
        });
      });
    };

    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (wrapRef.current) ro?.observe(wrapRef.current);
    document.fonts?.ready?.then(measure).catch(() => {});

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [children]);

  return (
    <Tag className={`snow-heading-el ${className}`} style={style}>
      <span ref={wrapRef} className="snow-heading">
        <SnowCap
          className="snow-cap-heading"
          style={box ? { left: box.left, right: 'auto', width: box.width } : undefined}
        />
        <span ref={textRef} className="snow-heading-text">{children}</span>
      </span>
    </Tag>
  );
}
