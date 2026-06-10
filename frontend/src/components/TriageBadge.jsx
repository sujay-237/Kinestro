import { motion } from 'framer-motion';

const TRIAGE_STYLES = {
  Standard: {
    bg: 'bg-blue-500/20',
    text: 'text-blue-300',
    border: 'border-blue-400/30',
    dot: 'bg-blue-400',
  },
  Urgent: {
    bg: 'bg-amber-500/20',
    text: 'text-amber-300',
    border: 'border-amber-400/30',
    dot: 'bg-amber-400',
  },
  Emergency: {
    bg: 'bg-red-500/30',
    text: 'text-red-300',
    border: 'border-red-400/50',
    dot: 'bg-red-500 animate-pulse',
  },
};

export function TriageBadge({ level, size = 'md' }) {
  const style = TRIAGE_STYLES[level] || TRIAGE_STYLES.Standard;
  const sizeClasses = size === 'sm' 
    ? 'px-2 py-0.5 text-xs' 
    : size === 'lg' 
    ? 'px-4 py-2 text-lg font-bold' 
    : 'px-3 py-1 text-sm';

  return (
    <motion.span
      className={`inline-flex items-center gap-1.5 rounded-full border ${style.bg} ${style.text} ${style.border} ${sizeClasses}`}
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 500, damping: 25 }}
    >
      <span className={`w-2 h-2 rounded-full ${style.dot}`} />
      {level}
    </motion.span>
  );
}
