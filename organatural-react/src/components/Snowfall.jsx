import { useEffect, useRef } from 'react';

function createSnowflakeSprite(detailed) {
  const spriteSize = 36;
  const half = spriteSize / 2;
  const radius = 14;
  const sprite = document.createElement('canvas');
  sprite.width = spriteSize;
  sprite.height = spriteSize;
  const sctx = sprite.getContext('2d');
  if (!sctx) return sprite;

  sctx.translate(half, half);
  sctx.lineCap = 'round';

  const drawArms = () => {
    sctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const angle = (i * Math.PI) / 3;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      sctx.moveTo(0, 0);
      sctx.lineTo(cos * radius, sin * radius);

      if (detailed) {
        const branchPos = radius * 0.58;
        const branchLen = radius * 0.34;
        const bx = cos * branchPos;
        const by = sin * branchPos;
        sctx.moveTo(bx, by);
        sctx.lineTo(bx + Math.cos(angle + 0.65) * branchLen, by + Math.sin(angle + 0.65) * branchLen);
        sctx.moveTo(bx, by);
        sctx.lineTo(bx + Math.cos(angle - 0.65) * branchLen, by + Math.sin(angle - 0.65) * branchLen);
      }
    }
    sctx.stroke();
  };

  sctx.lineWidth = 3.4;
  sctx.strokeStyle = 'rgba(30, 58, 47, 0.2)';
  drawArms();

  sctx.lineWidth = 2;
  sctx.strokeStyle = '#ffffff';
  drawArms();

  return sprite;
}

export default function Snowfall() {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const simpleSprite = createSnowflakeSprite(false);
    const detailedSprite = createSnowflakeSprite(true);

    let animId = 0;
    let dpr = 1;
    let width = 0;
    let height = 0;
    let flakes = [];
    let paused = document.hidden;

    const createFlake = (randomY = false) => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -14,
      size: 4.5 + Math.random() * 5.2,
      speedY: 0.65 + Math.random() * 1.1,
      swayAmp: 0.25 + Math.random() * 0.5,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.01 + Math.random() * 0.016,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.018,
      alpha: 0.55 + Math.random() * 0.4,
      detailed: Math.random() > 0.45,
    });

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const targetCount = width < 750 ? 20 : 32;
      if (flakes.length === 0) {
        flakes = Array.from({ length: targetCount }, () => createFlake(true));
      } else if (flakes.length < targetCount) {
        while (flakes.length < targetCount) flakes.push(createFlake(true));
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount;
      }
    };

    const render = () => {
      if (paused) {
        animId = 0;
        return;
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];
        f.swayPhase += f.swaySpeed;
        f.rotation += f.rotSpeed;
        f.y += f.speedY;
        f.x += Math.sin(f.swayPhase) * f.swayAmp;

        if (f.y > height + 16) {
          flakes[i] = createFlake(false);
          continue;
        }
        if (f.x > width + 16) f.x = -16;
        else if (f.x < -16) f.x = width + 16;

        const drawSize = f.size * 2.55;
        const half = drawSize / 2;
        const cos = Math.cos(f.rotation) * dpr;
        const sin = Math.sin(f.rotation) * dpr;
        ctx.setTransform(cos, sin, -sin, cos, f.x * dpr, f.y * dpr);
        ctx.globalAlpha = f.alpha;
        ctx.drawImage(f.detailed ? detailedSprite : simpleSprite, -half, -half, drawSize, drawSize);
      }

      animId = window.requestAnimationFrame(render);
    };

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused && !animId) {
        animId = window.requestAnimationFrame(render);
      }
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    if (!paused) animId = window.requestAnimationFrame(render);

    return () => {
      if (animId) window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 50,
      }}
    />
  );
}
