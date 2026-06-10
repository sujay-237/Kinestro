import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SkipForward, X, Stethoscope, Keyboard } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';

export function DoctorWidget({ send, state }) {
  const [visible, setVisible] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const currentlyServing = state?.currently_serving;
  const active = state?.active || [];

  const handleNext = useCallback(() => {
    send('doctor_next');
  }, [send]);

  // Keyboard shortcut: Ctrl + Shift + Space
  useEffect(() => {
    const handler = (e) => {
      if (e.ctrlKey && e.shiftKey && e.code === 'Space') {
        e.preventDefault();
        handleNext();
      }
      // Toggle widget with Ctrl + Shift + K
      if (e.ctrlKey && e.shiftKey && e.code === 'KeyK') {
        e.preventDefault();
        setVisible(v => !v);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleNext]);

  if (!visible) {
    return (
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full glass-strong flex items-center justify-center hover:scale-110 transition-transform shadow-2xl"
        onClick={() => setVisible(true)}
        title="Open Doctor Widget (Ctrl+Shift+K)"
      >
        <Stethoscope className="w-6 h-6 text-teal-300" />
      </motion.button>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 50, scale: 0.9 }}
      className={`fixed z-50 ${minimized ? 'bottom-6 right-6 w-auto' : 'bottom-6 right-6 w-80'}`}
    >
      <GlassCard className="overflow-hidden">
        {/* Header */}
        <div className="p-4 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2">
            <Stethoscope className="w-4 h-4 text-teal-300" />
            <span className="font-bold text-sm">Doctor Widget</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setMinimized(!minimized)}
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
              title={minimized ? 'Expand' : 'Minimize'}
            >
              {minimized ? <Keyboard className="w-4 h-4" /> : <span className="text-xs px-1">—</span>}
            </button>
            <button
              onClick={() => setVisible(false)}
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <AnimatePresence>
          {!minimized && (
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: 'auto' }}
              exit={{ height: 0 }}
              className="overflow-hidden"
            >
              <div className="p-4 space-y-4">
                {/* Current Patient */}
                <div className="text-center">
                  <p className="text-xs text-white/50 uppercase tracking-wider mb-1">Currently Serving</p>
                  {currentlyServing ? (
                    <>
                      <p className="text-4xl font-black text-teal-300">#{currentlyServing.token}</p>
                      <p className="text-lg font-semibold mt-1">{currentlyServing.name}</p>
                    </>
                  ) : (
                    <p className="text-2xl font-bold text-white/30 py-2">—</p>
                  )}
                </div>

                {/* Next Patient Preview */}
                {active.length > 0 && (
                  <div className="bg-white/5 rounded-xl p-3">
                    <p className="text-xs text-white/50 mb-1">Next Up</p>
                    <div className="flex items-center justify-between">
                      <span className="font-bold">#{active[0].token} {active[0].name}</span>
                      <span className="text-xs text-white/40">{active[0].triage}</span>
                    </div>
                  </div>
                )}

                {/* Next Button */}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleNext}
                  className="w-full py-3 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all"
                  style={{
                    background: 'linear-gradient(135deg, rgba(45,212,191,0.8), rgba(56,189,248,0.8))',
                    boxShadow: '0 4px 20px rgba(45,212,191,0.3)',
                  }}
                >
                  <SkipForward className="w-4 h-4" />
                  Call Next
                </motion.button>

                {/* Keyboard hint */}
                <p className="text-xs text-center text-white/30">
                  Shortcut: <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-white/50 font-mono text-xs">Ctrl+Shift+Space</kbd>
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </GlassCard>
    </motion.div>
  );
}
