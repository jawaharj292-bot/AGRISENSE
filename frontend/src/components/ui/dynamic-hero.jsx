import { useCallback, useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';

/**
 * DynamicHero — Adapted from @jahed/dynamic-hero (21st.dev) into AGRISENSE's
 * semantic CSS-token system (works seamlessly in Obsidian Dark & Crisp Daylight).
 */
export function DynamicHero({
  badge,
  heading,
  headingAccent,
  tagline,
  buttonText = 'Open Workspace',
  onButtonClick,
  secondaryAction,
  previewContent,
}) {
  const canvasRef = useRef(null);
  const targetRef = useRef(null);
  const mousePosRef = useRef({ x: null, y: null });
  const ctxRef = useRef(null);
  const rafRef = useRef(null);
  const arrowRgbRef = useRef('242, 246, 243');

  useEffect(() => {
    const syncColor = () => {
      const value = getComputedStyle(document.documentElement)
        .getPropertyValue('--arrow-rgb')
        .trim();
      arrowRgbRef.current = value || '242, 246, 243';
    };

    syncColor();
    const observer = new MutationObserver(syncColor);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  const drawArrow = useCallback(() => {
    if (!canvasRef.current || !targetRef.current || !ctxRef.current) return;
    const ctx = ctxRef.current;
    const { x: x0, y: y0 } = mousePosRef.current;
    if (x0 === null || y0 === null) return;

    const rect = targetRef.current.getBoundingClientRect();
    // Hide arrow when button is scrolled out of viewport
    if (rect.bottom < 0 || rect.top > window.innerHeight) return;

    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const a = Math.atan2(cy - y0, cx - x0);
    const x1 = cx - Math.cos(a) * (rect.width / 2 + 12);
    const y1 = cy - Math.sin(a) * (rect.height / 2 + 12);

    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    const offset = Math.min(200, Math.hypot(x1 - x0, y1 - y0) * 0.45);
    const t = Math.max(-1, Math.min(1, (y0 - y1) / 200));
    const controlX = midX;
    const controlY = midY + offset * t;

    const r = Math.hypot(x1 - x0, y1 - y0);
    const opacity = Math.max(
      0,
      Math.min(0.6, (r - Math.max(rect.width, rect.height) / 2) / 460)
    );
    if (opacity <= 0.02) return;

    ctx.strokeStyle = `rgba(${arrowRgbRef.current}, ${opacity})`;
    ctx.lineWidth = 1.75;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(controlX, controlY, x1, y1);
    ctx.setLineDash([9, 5]);
    ctx.stroke();
    ctx.restore();

    const angle = Math.atan2(y1 - controlY, x1 - controlX);
    const headLength = 10;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(
      x1 - headLength * Math.cos(angle - Math.PI / 6),
      y1 - headLength * Math.sin(angle - Math.PI / 6)
    );
    ctx.moveTo(x1, y1);
    ctx.lineTo(
      x1 - headLength * Math.cos(angle + Math.PI / 6),
      y1 - headLength * Math.sin(angle + Math.PI / 6)
    );
    ctx.stroke();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    ctxRef.current = canvas.getContext('2d');

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const handleMove = (e) => {
      mousePosRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleLeave = () => {
      mousePosRef.current = { x: null, y: null };
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseleave', handleLeave);
    resize();

    const loop = () => {
      if (ctxRef.current && canvasRef.current) {
        ctxRef.current.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        drawArrow();
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [drawArrow]);

  return (
    <div className="relative">
      <div className="mx-auto max-w-4xl px-5 pb-12 pt-14 text-center sm:px-8 sm:pt-20 lg:pt-24">
        {badge && <div className="mb-6 flex justify-center">{badge}</div>}

        <h1 className="text-4xl font-semibold tracking-tight leading-[1.06] text-[var(--foreground)] sm:text-5xl lg:text-6xl">
          {heading}
          {headingAccent && (
            <>
              {' '}
              <span className="text-[var(--accent)]">{headingAccent}</span>
            </>
          )}
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-[var(--muted-foreground)] sm:text-base">
          {tagline}
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <button
            ref={targetRef}
            type="button"
            onClick={onButtonClick}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--foreground)] px-5 py-2.5 text-sm font-semibold text-[var(--background)] transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          >
            {buttonText}
            <ArrowRight className="h-4 w-4" />
          </button>
          {secondaryAction}
        </div>
      </div>

      {previewContent && (
        <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-8">
          <div className="rounded-[1.75rem] border border-[var(--border-strong)] bg-[var(--card-2)] p-1.5 shadow-2xl shadow-black/25">
            <div className="overflow-hidden rounded-[1.4rem] border border-[var(--border)] bg-[var(--card)]">
              {previewContent}
            </div>
          </div>
        </div>
      )}

      {/* Hidden on touch/small screens where hover cursors don't exist */}
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-20 hidden md:block" />
    </div>
  );
}
