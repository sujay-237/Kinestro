import { useMemo } from 'react';

const THEMES = {
  calm: {
    bg: 'bg-gradient-to-br from-teal-950 via-cyan-950 to-slate-950',
    accent: 'text-teal-400',
    glow: 'shadow-teal-500/30',
    ring: 'ring-teal-400/50',
    button: 'bg-teal-500/80 hover:bg-teal-400/80',
    chart: '#2dd4bf',
  },
  moderate: {
    bg: 'bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950',
    accent: 'text-purple-400',
    glow: 'shadow-purple-500/30',
    ring: 'ring-purple-400/50',
    button: 'bg-purple-500/80 hover:bg-purple-400/80',
    chart: '#a78bfa',
  },
  long_wait: {
    bg: 'bg-gradient-to-br from-amber-950 via-rose-950 to-orange-950',
    accent: 'text-rose-400',
    glow: 'shadow-rose-500/30',
    ring: 'ring-rose-400/50',
    button: 'bg-rose-500/80 hover:bg-rose-400/80',
    chart: '#fb7185',
  },
};

export function useTheme(queueLength = 0, totalWaitMinutes = 0) {
  const theme = useMemo(() => {
    if (totalWaitMinutes > 45 || queueLength > 10) return 'long_wait';
    if (queueLength >= 5) return 'moderate';
    return 'calm';
  }, [queueLength, totalWaitMinutes]);

  return { theme, colors: THEMES[theme] };
}
