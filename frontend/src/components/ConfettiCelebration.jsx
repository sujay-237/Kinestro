import { useEffect } from 'react';
import confetti from 'canvas-confetti';

export function ConfettiCelebration({ trigger }) {
  useEffect(() => {
    if (!trigger) return;

    const duration = 3000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 5,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#2dd4bf', '#a78bfa', '#fb7185', '#fbbf24', '#34d399'],
      });
      confetti({
        particleCount: 5,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#2dd4bf', '#a78bfa', '#fb7185', '#fbbf24', '#34d399'],
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };

    // Big burst
    confetti({
      particleCount: 150,
      spread: 100,
      origin: { y: 0.6 },
      colors: ['#2dd4bf', '#a78bfa', '#fb7185', '#fbbf24', '#34d399', '#60a5fa'],
      disableForReducedMotion: true,
    });

    frame();
  }, [trigger]);

  return null;
}
