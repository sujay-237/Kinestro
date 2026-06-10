import { motion } from 'framer-motion';

export function GlassCard({ children, className = '', hover = true, emergency = false }) {
  return (
    <motion.div
      className={`
        relative overflow-hidden
        bg-white/10 backdrop-blur-xl 
        border border-white/20 rounded-2xl 
        shadow-2xl
        ${hover ? 'hover:bg-white/15 hover:scale-[1.01]' : ''}
        ${emergency ? 'ring-2 ring-red-500/70 animate-pulse' : ''}
        transition-all duration-300
        ${className}
      `}
      whileTap={hover ? { scale: 0.98 } : undefined}
    >
      {emergency && (
        <div className="absolute inset-0 bg-red-500/10 animate-pulse pointer-events-none" />
      )}
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}
