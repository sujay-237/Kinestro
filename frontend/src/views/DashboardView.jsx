import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Monitor, ClipboardList, Activity, Clock, Users,
  ChevronRight, Stethoscope, Calendar, MapPin, Phone
} from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { TriageBadge } from '../components/TriageBadge';

export function DashboardView({ state, connected, emergencyAlert }) {
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(new Date());

  const active = state?.active || [];
  const currentlyServing = state?.currently_serving;
  const nextPatient = active[0] || null;
  const totalServed = state?.total_served_today || 0;
  const avgConsultation = state?.avg_consultation_minutes || 15;
  const totalWait = state?.total_wait_minutes || 0;
  const theme = state?.theme || 'calm';

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const themeGradients = {
    calm: 'from-teal-500/20 to-cyan-500/20 border-teal-400/30',
    moderate: 'from-purple-500/20 to-indigo-500/20 border-purple-400/30',
    long_wait: 'from-rose-500/20 to-amber-500/20 border-rose-400/30',
  };

  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      {/* Top Status Bar */}
      <div className="px-6 pt-6 pb-2">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
              <Stethoscope className="w-5 h-5 text-teal-300" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight">Kinestro</h1>
              <p className="text-xs text-white/50">Where waiting becomes a beautiful transition</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-2xl font-mono font-bold">
                {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
              <p className="text-xs text-white/40">
                {currentTime.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}
              </p>
            </div>
            <div className={`w-3 h-3 rounded-full ${connected ? 'bg-green-400' : 'bg-red-400'} animate-pulse`} />
          </div>
        </div>
      </div>

      {/* Live Token Status — Hero Strip */}
      <div className="px-6 pb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Currently Serving */}
          <motion.div
            layout
            className={`glass bg-gradient-to-br ${themeGradients[theme]} rounded-2xl p-5 border`}
          >
            <div className="flex items-center gap-2 mb-2">
              <Activity className="w-4 h-4 text-white/60" />
              <span className="text-xs uppercase tracking-wider text-white/60 font-semibold">Now Serving</span>
            </div>
            {currentlyServing ? (
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-white/10 flex items-center justify-center">
                  <span className="text-3xl font-black text-teal-300">{currentlyServing.token}</span>
                </div>
                <div>
                  <p className="text-xl font-bold">{currentlyServing.name}</p>
                  <TriageBadge level={currentlyServing.triage} size="sm" />
                </div>
              </div>
            ) : (
              <p className="text-lg text-white/40 py-2">Waiting for next patient...</p>
            )}
          </motion.div>

          {/* Next Scheduled */}
          <motion.div
            layout
            className="glass rounded-2xl p-5 border border-white/10"
          >
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-white/60" />
              <span className="text-xs uppercase tracking-wider text-white/60 font-semibold">Next Scheduled</span>
            </div>
            {nextPatient ? (
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-white/10 flex items-center justify-center">
                  <span className="text-3xl font-black text-purple-300">{nextPatient.token}</span>
                </div>
                <div>
                  <p className="text-xl font-bold">{nextPatient.name}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <TriageBadge level={nextPatient.triage} size="sm" />
                    <span className="text-xs text-white/40">Est. {avgConsultation}m</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-lg text-white/40 py-2">No patients in queue</p>
            )}
          </motion.div>

          {/* Quick Stats */}
          <div className="glass rounded-2xl p-5 border border-white/10">
            <div className="flex items-center gap-2 mb-3">
              <Users className="w-4 h-4 text-white/60" />
              <span className="text-xs uppercase tracking-wider text-white/60 font-semibold">Queue Overview</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="text-center p-2 rounded-xl bg-white/5">
                <p className="text-2xl font-black">{active.length}</p>
                <p className="text-xs text-white/40">Waiting</p>
              </div>
              <div className="text-center p-2 rounded-xl bg-white/5">
                <p className="text-2xl font-black">{totalServed}</p>
                <p className="text-xs text-white/40">Served Today</p>
              </div>
              <div className="text-center p-2 rounded-xl bg-white/5">
                <p className="text-2xl font-black">{totalWait}m</p>
                <p className="text-xs text-white/40">Total Wait</p>
              </div>
              <div className="text-center p-2 rounded-xl bg-white/5">
                <p className="text-2xl font-black">{avgConsultation}m</p>
                <p className="text-xs text-white/40">Avg. Consult</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Emergency Alert */}
      <AnimatePresence>
        {emergencyAlert && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="px-6 pb-4"
          >
            <div className="glass bg-red-500/20 border-red-500/50 rounded-2xl p-4 flex items-center gap-3">
              <Activity className="w-6 h-6 text-red-400 animate-pulse" />
              <div>
                <p className="font-bold text-red-300">EMERGENCY ALERT</p>
                <p className="text-sm text-red-200/80">
                  Token {emergencyAlert.token} — {emergencyAlert.name} has been prioritized to the front
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navigation Cards */}
      <div className="flex-1 px-6 pb-8">
        <h2 className="text-lg font-bold text-white/60 mb-4 uppercase tracking-wider">Select View</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
          {/* Patient View Card */}
          <motion.button
            whileHover={{ scale: 1.02, y: -4 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/patient')}
            className="group relative overflow-hidden glass-strong rounded-3xl p-8 text-left border border-white/20 hover:border-teal-400/40 transition-all"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-teal-500/10 rounded-full blur-3xl group-hover:bg-teal-500/20 transition-all" />
            <div className="relative z-10">
              <div className="w-14 h-14 rounded-2xl bg-teal-500/20 flex items-center justify-center mb-5 group-hover:bg-teal-500/30 transition-all">
                <Monitor className="w-7 h-7 text-teal-300" />
              </div>
              <h3 className="text-2xl font-black mb-2">Patient View</h3>
              <p className="text-white/50 text-sm mb-4 leading-relaxed">
                Digital signage for the waiting room. Displays current token, upcoming queue, and live announcements.
              </p>
              <div className="flex items-center gap-2 text-teal-300 font-semibold text-sm">
                <span>Open Display</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </motion.button>

          {/* Receptionist View Card */}
          <motion.button
            whileHover={{ scale: 1.02, y: -4 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/receptionist')}
            className="group relative overflow-hidden glass-strong rounded-3xl p-8 text-left border border-white/20 hover:border-purple-400/40 transition-all"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl group-hover:bg-purple-500/20 transition-all" />
            <div className="relative z-10">
              <div className="w-14 h-14 rounded-2xl bg-purple-500/20 flex items-center justify-center mb-5 group-hover:bg-purple-500/30 transition-all">
                <ClipboardList className="w-7 h-7 text-purple-300" />
              </div>
              <h3 className="text-2xl font-black mb-2">Receptionist View</h3>
              <p className="text-white/50 text-sm mb-4 leading-relaxed">
                Full queue management dashboard. Issue tokens, triage patients, reorder queue, and view analytics.
              </p>
              <div className="flex items-center gap-2 text-purple-300 font-semibold text-sm">
                <span>Open Dashboard</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </motion.button>
        </div>

        {/* General Info Section */}
        <div className="mt-8 max-w-4xl">
          <h2 className="text-lg font-bold text-white/60 mb-4 uppercase tracking-wider">Clinic Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <GlassCard className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-blue-300" />
                </div>
                <h4 className="font-bold">Location</h4>
              </div>
              <p className="text-sm text-white/50 leading-relaxed">
                Main Clinic Building<br />
                Ground Floor, Wing A
              </p>
            </GlassCard>

            <GlassCard className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-amber-300" />
                </div>
                <h4 className="font-bold">Operating Hours</h4>
              </div>
              <p className="text-sm text-white/50 leading-relaxed">
                Mon — Sat: 8:00 AM — 8:00 PM<br />
                Sunday: 9:00 AM — 2:00 PM
              </p>
            </GlassCard>

            <GlassCard className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center">
                  <Phone className="w-5 h-5 text-green-300" />
                </div>
                <h4 className="font-bold">Contact</h4>
              </div>
              <p className="text-sm text-white/50 leading-relaxed">
                Reception: +1 (555) 123-4567<br />
                Emergency: +1 (555) 987-6543
              </p>
            </GlassCard>
          </div>
        </div>

        {/* Theme Indicator */}
        <div className="mt-6 flex items-center gap-3 max-w-4xl">
          <div className={`w-3 h-3 rounded-full animate-pulse ${
            theme === 'calm' ? 'bg-teal-400' :
            theme === 'moderate' ? 'bg-purple-400' :
            'bg-rose-400'
          }`} />
          <span className="text-sm text-white/40">
            Current queue status:
            <span className={`font-semibold ml-1 ${
              theme === 'calm' ? 'text-teal-300' :
              theme === 'moderate' ? 'text-purple-300' :
              'text-rose-300'
            }`}>
              {theme === 'calm' ? 'Calm & Short Queue' :
               theme === 'moderate' ? 'Moderate Queue' :
               'Long Wait Time — High Volume'}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
