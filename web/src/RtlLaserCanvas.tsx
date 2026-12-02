import { useEffect, useRef } from "react";

interface ScanWave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

interface ProbeBox {
  bx: number;
  by: number;
  w: number;
  h: number;
  label: string;
}

interface Props {
  hostRef: React.RefObject<HTMLElement | null>;
}

const BOXES: ProbeBox[] = [
  { bx: 0.62, by: 0.16, w: 148, h: 48, label: "margin-inline-start" },
  { bx: 0.72, by: 0.42, w: 164, h: 52, label: "dir=\"rtl\" · bidi OK" },
  { bx: 0.57, by: 0.68, w: 152, h: 46, label: "ZWNJ · ی/ک" },
];

export function RtlLaserCanvas({ hostRef }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wavesRef = useRef<ScanWave[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let t = 0;
    let last = performance.now();
    let visible = true;

    const resize = () => {
      const rect = host.getBoundingClientRect();
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };

    const draw = (dt: number) => {
      if (!rm) t += dt;
      const dark = document.documentElement.getAttribute("data-theme") === "dark";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Architectural RTL metrology ruler ticks along bottom edge
      ctx.strokeStyle = dark ? "rgba(56, 189, 248, 0.18)" : "rgba(2, 132, 199, 0.16)";
      ctx.lineWidth = 1;
      for (let x = 16; x < w; x += 24) {
        const major = x % 120 === 16;
        ctx.beginPath();
        ctx.moveTo(x, h - (major ? 14 : 7));
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      // Sweeping cyan laser scanline moving horizontally across stage
      const sweep = ((t * 0.16) % 1) * w;
      const beam = ctx.createLinearGradient(sweep - 90, 0, sweep + 12, 0);
      beam.addColorStop(0, "rgba(56, 189, 248, 0)");
      beam.addColorStop(0.85, dark ? "rgba(56, 189, 248, 0.14)" : "rgba(2, 132, 199, 0.12)");
      beam.addColorStop(1, dark ? "rgba(56, 189, 248, 0.45)" : "rgba(2, 132, 199, 0.35)");
      ctx.fillStyle = beam;
      ctx.fillRect(Math.max(0, sweep - 90), 0, 102, h);

      ctx.strokeStyle = dark ? "rgba(56, 189, 248, 0.55)" : "rgba(2, 132, 199, 0.48)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sweep, 0);
      ctx.lineTo(sweep, h);
      ctx.stroke();

      // Inspection wireframe cards placed on opposite side from hero copy (left in RTL, right in LTR)
      if (w >= 760) {
        const rtl = document.documentElement.dir === "rtl";
        BOXES.forEach((b, idx) => {
          const rx = rtl ? (1 - b.bx - b.w / w) * 0.55 + 0.04 : b.bx;
          const x = Math.max(16, Math.min(w - b.w - 24, rx * w));
          const y = b.by * h;
          const fixed = sweep >= x + b.w * 0.45;
          const drift = fixed ? 0 : Math.sin(t * 2.2 + idx) * 9;
          const col = fixed
            ? dark ? "rgba(52, 211, 153, 0.52)" : "rgba(5, 150, 105, 0.45)"
            : dark ? "rgba(251, 113, 133, 0.55)" : "rgba(225, 29, 72, 0.48)";

          ctx.save();
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.4;
          if (!fixed) ctx.setLineDash([5, 4]);
          ctx.strokeRect(x + drift, y, b.w, b.h);
          ctx.fillStyle = fixed
            ? dark ? "rgba(16, 185, 129, 0.08)" : "rgba(5, 150, 105, 0.06)"
            : dark ? "rgba(244, 63, 94, 0.08)" : "rgba(225, 29, 72, 0.05)";
          ctx.fillRect(x + drift, y, b.w, b.h);
          ctx.setLineDash([]);
          ctx.fillStyle = col;
          ctx.font = "600 10px ui-monospace, SFMono-Regular, monospace";
          ctx.textAlign = "left";
          ctx.fillText(fixed ? `✓ ${b.label}` : `! physical LTR`, x + drift + 9, y + 28);
          ctx.restore();
        });
      }

      // Click-triggered circular inspection sonar waves
      for (let i = wavesRef.current.length - 1; i >= 0; i -= 1) {
        const wv = wavesRef.current[i];
        wv.r += dt * 360;
        wv.alpha *= Math.pow(0.18, dt);
        if (wv.r >= wv.maxR || wv.alpha < 0.02) {
          wavesRef.current.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = dark
          ? `rgba(56, 189, 248, ${wv.alpha.toFixed(3)})`
          : `rgba(2, 132, 199, ${wv.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      if (!document.hidden && visible) draw(dt);
      if (!rm) raf = requestAnimationFrame(tick);
    };

    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement)?.closest("a, button, input, select")) return;
      const hr = host.getBoundingClientRect();
      wavesRef.current.push({
        x: e.clientX - hr.left,
        y: e.clientY - hr.top,
        r: 12,
        maxR: 320,
        alpha: 0.75,
      });
    };

    resize();
    draw(0);
    if (!rm) raf = requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    host.addEventListener("pointerdown", onPointerDown);

    const io =
      "IntersectionObserver" in window
        ? new IntersectionObserver((entries) => {
            visible = entries[0]?.isIntersecting ?? true;
          })
        : null;
    io?.observe(host);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      host.removeEventListener("pointerdown", onPointerDown);
      io?.disconnect();
    };
  }, [hostRef]);

  return <canvas ref={canvasRef} className="rg-hero-canvas" aria-hidden="true" />;
}
