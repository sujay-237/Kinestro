import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

export function BackgroundCanvas({ theme }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;
    let time = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const colors = {
      calm: [
        { r: 15, g: 118, b: 110 },   // teal-700
        { r: 8, g: 51, b: 68 },      // cyan-950
        { r: 15, g: 23, b: 42 },     // slate-950
      ],
      moderate: [
        { r: 49, g: 46, b: 129 },    // indigo-950
        { r: 88, g: 28, b: 135 },    // purple-950
        { r: 15, g: 23, b: 42 },     // slate-950
      ],
      long_wait: [
        { r: 120, g: 53, b: 15 },    // amber-950
        { r: 136, g: 19, b: 55 },    // rose-950
        { r: 67, g: 20, b: 7 },      // orange-950
      ],
    };

    const blobs = [
      { x: 0.2, y: 0.3, r: 0.4, speed: 0.0003, phase: 0 },
      { x: 0.7, y: 0.6, r: 0.35, speed: 0.0004, phase: 1 },
      { x: 0.5, y: 0.2, r: 0.3, speed: 0.0005, phase: 2 },
      { x: 0.3, y: 0.8, r: 0.25, speed: 0.00035, phase: 3 },
    ];

    const draw = () => {
      time += 1;
      const palette = colors[theme] || colors.calm;
      const w = canvas.width;
      const h = canvas.height;

      // Base gradient
      const baseGrad = ctx.createLinearGradient(0, 0, w, h);
      baseGrad.addColorStop(0, `rgb(${palette[0].r},${palette[0].g},${palette[0].b})`);
      baseGrad.addColorStop(0.5, `rgb(${palette[1].r},${palette[1].g},${palette[1].b})`);
      baseGrad.addColorStop(1, `rgb(${palette[2].r},${palette[2].g},${palette[2].b})`);
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, w, h);

      // Draw organic blobs
      blobs.forEach((blob, i) => {
        const bx = w * (blob.x + Math.sin(time * blob.speed + blob.phase) * 0.1);
        const by = h * (blob.y + Math.cos(time * blob.speed * 0.7 + blob.phase) * 0.1);
        const br = Math.min(w, h) * blob.r;

        const grad = ctx.createRadialGradient(bx, by, 0, bx, by, br);
        const c = palette[i % palette.length];
        grad.addColorStop(0, `rgba(${c.r + 40},${c.g + 40},${c.b + 40},0.15)`);
        grad.addColorStop(0.5, `rgba(${c.r + 20},${c.g + 20},${c.b + 20},0.08)`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      });

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: -1,
      }}
    />
  );
}

export function FloatingShapes() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 0 }}>
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full bg-white/5 backdrop-blur-3xl"
          style={{
            width: `${150 + i * 80}px`,
            height: `${150 + i * 80}px`,
            left: `${10 + i * 15}%`,
            top: `${20 + (i % 3) * 25}%`,
          }}
          animate={{
            x: [0, 30, -20, 0],
            y: [0, -40, 20, 0],
            scale: [1, 1.1, 0.95, 1],
          }}
          transition={{
            duration: 8 + i * 2,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: i * 0.5,
          }}
        />
      ))}
    </div>
  );
}
