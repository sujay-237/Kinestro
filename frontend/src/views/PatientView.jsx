import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Users, AlertTriangle, Activity } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { TriageBadge } from '../components/TriageBadge';
import { useTheme } from '../hooks/useTheme';

export function PatientView({ state, send, lastAnnouncement, emergencyAlert }) {
  const scrollRef = useRef(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const active = state?.active || [];
  const currentlyServing = state?.currently_serving;
  const theme = state?.theme || 'calm';
  const avgConsultation = state?.avg_consultation_minutes || 15;
  const { colors } = useTheme(active.length, state?.total_wait_minutes || 0);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Auto-scroll upcoming queue
  useEffect(() => {
    if (!scrollRef.current || active.length <= 5) return;
    const interval = setInterval(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollBy({ top: 80, behavior: 'smooth' });
        if (
          scrollRef.current.scrollTop + scrollRef.current.clientHeight >=
          scrollRef.current.scrollHeight - 10
        ) {
          scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [active.length]);

  const tokensAhead = (targetToken) => {
    const idx = active.findIndex(p => p.token === targetToken);
    return idx > 0 ? idx : 0;
  };

  const estWaitMinutes = (position) => position * avgConsultation;

  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      {/* Header */}
      <header className="p-8 pb-4">
        <div className="flex items-center justify-between">
          <div>
            <motion.h1
              className="text-6xl md:text-8xl font-black tracking-tighter text-glow"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1 }}
            >
              Kinestro
            </motion.h1>
            <motion.p
              className="text-xl md:text-2xl text-white/60 mt-2 font-light tracking-wide"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5, duration: 1 }}
            >
              Where waiting becomes a beautiful transition
            </motion.p>
          </div>
          <div className="text-right">
            <p className="text-4xl font-mono font-bold">
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
            <p className="text-white/40 text-sm mt-1">
              {currentTime.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
          </div>
        </div>
      </header>

      {/* Emergency Banner */}
      <AnimatePresence>
        {emergencyAlert && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mx-8 mb-4"
          >
            <div className="glass bg-red-500/20 border-red-500/50 rounded-2xl p-6 flex items-center gap-4">
              <AlertTriangle className="w-10 h-10 text-red-400 animate-pulse" />
              <div>
                <p className="text-2xl font-black text-red-300">EMERGENCY PRIORITY</p>
                <p className="text-lg text-red-200/80">
                  Token {emergencyAlert.token} — {emergencyAlert.name} has been moved to the front of the queue
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-8 px-8 pb-8">
        {/* Left: Now Serving Hero */}
        <div className="flex flex-col gap-6">
          <GlassCard className="flex-1 flex flex-col items-center justify-center p-8 min-h-[400px]">
            <motion.div
              className="text-center"
              key={currentlyServing?.token || 'empty'}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            >
              <p className="text-white/50 text-lg uppercase tracking-widest mb-4 flex items-center justify-center gap-2">
                <Activity className="w-5 h-5" />
                Now Serving
              </p>

              {currentlyServing ? (
                <>
                  <div className="relative inline-block">
                    <motion.div
                      className="absolute inset-0 rounded-full"
                      animate={{
                        boxShadow: [
                          '0 0 40px rgba(45,212,191,0.3)',
                          '0 0 80px rgba(45,212,191,0.5)',
                          '0 0 40px rgba(45,212,191,0.3)',
                        ],
                      }}
                      transition={{ duration: 2, repeat: Infinity }}
                    />
                    <div className="relative w-48 h-48 md:w-64 md:h-64 rounded-full border-4 border-teal-400/50 flex items-center justify-center bg-white/5 backdrop-blur-xl">
                      <span className="text-8xl md:text-9xl font-black text-teal-300 text-glow">
                        {currentlyServing.token}
                      </span>
                    </div>
                  </div>
                  <p className="text-3xl md:text-4xl font-bold mt-6">{currentlyServing.name}</p>
                  <div className="mt-3">
                    <TriageBadge level={currentlyServing.triage} size="lg" />
                  </div>
                </>
              ) : (
                <div className="py-20">
                  <p className="text-6xl font-black text-white/20">—</p>
                  <p className="text-xl text-white/40 mt-4">Waiting for next patient</p>
                </div>
              )}
            </motion.div>
          </GlassCard>

          {/* Stats Row */}
          <div className="grid grid-cols-2 gap-4">
            <GlassCard className="p-6 text-center">
              <Users className="w-8 h-8 mx-auto mb-2 text-purple-400" />
              <p className="text-5xl font-black">{active.length}</p>
              <p className="text-white/50 mt-1">Patients Waiting</p>
            </GlassCard>
            <GlassCard className="p-6 text-center">
              <Clock className="w-8 h-8 mx-auto mb-2 text-amber-400" />
              <p className="text-5xl font-black">
                {active.length > 0 ? `${active.length * avgConsultation}m` : '0m'}
              </p>
              <p className="text-white/50 mt-1">Estimated Wait</p>
            </GlassCard>
          </div>
        </div>

        {/* Right: Upcoming Queue Scrollboard */}
        <div className="flex flex-col">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2 px-2">
            <Users className="w-5 h-5" />
            Upcoming Queue
          </h2>
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto space-y-3 pr-2"
            style={{ maxHeight: 'calc(100vh - 280px)' }}
          >
            <AnimatePresence mode="popLayout">
              {active.map((patient, index) => {
                const wait = estWaitMinutes(index);
                return (
                  <motion.div
                    key={patient.token}
                    layout
                    initial={{ opacity: 0, y: 30, rotateX: -10 }}
                    animate={{ opacity: 1, y: 0, rotateX: 0 }}
                    exit={{ opacity: 0, x: 100 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: false, margin: '-50px' }}
                  >
                    <GlassCard
                      className={`${index === 0 ? 'border-l-4 border-l-teal-400/60' : ''}`}
                      hover={false}
                    >
                      <div className="p-5 flex items-center gap-4">
                        <div className="w-16 h-16 rounded-xl bg-white/10 flex items-center justify-center flex-shrink-0">
                          <span className="text-3xl font-black">{patient.token}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-bold text-xl truncate">{patient.name}</h3>
                            <TriageBadge level={patient.triage} size="sm" />
                          </div>
                          <div className="flex items-center gap-4 text-sm text-white/50">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Est. wait: {wait}m
                            </span>
                            <span>{index + 1} ahead</span>
                          </div>
                        </div>
                        {index === 0 && (
                          <div className="px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-300 text-sm font-semibold">
                            NEXT
                          </div>
                        )}
                      </div>
                    </GlassCard>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {active.length === 0 && (
              <GlassCard className="p-12 text-center">
                <p className="text-white/40 text-xl">No patients in queue</p>
                <p className="text-white/30 text-sm mt-2">The clinic is currently clear</p>
              </GlassCard>
            )}
          </div>
        </div>
      </div>

      {/* Last Announcement Ticker */}
      <AnimatePresence>
        {lastAnnouncement && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-0 left-0 right-0 z-30"
          >
            <div className="glass-strong border-t border-white/20 p-4">
              <p className="text-center text-lg font-semibold">
                <span className="text-teal-400 font-black">Token {lastAnnouncement.token}</span>
                {' — '}
                <span>{lastAnnouncement.name}</span>
                {' — '}
                <span className="text-white/70">{lastAnnouncement.message}</span>
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
