import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import {
  Plus, Phone, Pause, Play, SkipForward, BarChart3, ChevronRight,
  Clock, Users, AlertTriangle, X, GripVertical, TrendingUp, Calendar
} from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { TriageBadge } from '../components/TriageBadge';
import { useAudio } from '../hooks/useAudio';
import { useTheme } from '../hooks/useTheme';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell
} from 'recharts';

export function ReceptionistView({ state, send, connected, emergencyAlert }) {
  const [name, setName] = useState('');
  const [triage, setTriage] = useState('Standard');
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [reorderItems, setReorderItems] = useState([]);
  const [tick, setTick] = useState(0);
  const { playSuccess, playWarning } = useAudio();
  const emergencyRef = useRef(null);

  const active = state?.active || [];
  const onHold = state?.on_hold || [];
  const currentlyServing = state?.currently_serving;
  const totalServed = state?.total_served_today || 0;
  const theme = state?.theme || 'calm';
  const backendAvg = state?.avg_consultation_minutes || 15;
  const actualAvg = state?.avg_actual_time;
  const isLiveAvg = actualAvg !== null && actualAvg !== undefined;
  const { colors } = useTheme(active.length, state?.total_wait_minutes || 0);

  // Live timer to refresh waiting times every 30s
  useEffect(() => {
    const interval = setInterval(() => setTick(t => t + 1), 30000);
    return () => clearInterval(interval);
  }, []);

  // Sync reorder items with active queue
  useEffect(() => {
    setReorderItems(active.map(p => p.token));
  }, [active.length]);

  // Emergency flash
  useEffect(() => {
    if (emergencyAlert) {
      playWarning();
      if (emergencyRef.current) {
        emergencyRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [emergencyAlert, playWarning]);

  const handleIssueToken = () => {
    if (!name.trim()) return;
    send('add_patient', { name: name.trim(), triage });
    if (triage === 'Emergency') playWarning();
    else playSuccess();
    setName('');
    setTriage('Standard');
  };

  const handleCallNext = () => {
    send('call_next');
  };

  const handleHold = (token) => {
    send('hold', { token });
  };

  const handleRestore = (token) => {
    send('restore', { token });
  };

  const handleReorder = (newOrder) => {
    setReorderItems(newOrder);
  };

  const handleReorderCommit = () => {
    send('reorder', { ordered_tokens: reorderItems });
  };

  // Build hourly chart data from state if available, else mock
  const hourlyData = state?.hourly_counts
    ? Object.entries(state.hourly_counts).map(([h, c]) => ({ hour: `${h}:00`, count: c }))
    : [
        { hour: '8:00', count: 5 },
        { hour: '9:00', count: 12 },
        { hour: '10:00', count: 18 },
        { hour: '11:00', count: 15 },
        { hour: '12:00', count: 8 },
        { hour: '13:00', count: 6 },
        { hour: '14:00', count: 10 },
        { hour: '15:00', count: 14 },
      ];

  const getPatientByToken = (token) => active.find(p => p.token === token);

  return (
    <div className="relative z-10 min-h-screen p-6">
      {/* Header */}
      <header className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-glow">
            Kinestro
          </h1>
          <p className="text-white/60 text-sm mt-1">
            Where waiting becomes a beautiful transition
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="glass px-4 py-2 flex items-center gap-2">
            <Users className="w-4 h-4 text-white/70" />
            <span className="font-bold">{active.length}</span>
            <span className="text-white/50 text-sm">waiting</span>
          </div>
          <div className="glass px-4 py-2 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-white/70" />
            <span className="text-sm">{totalServed} served today</span>
          </div>
          <div className={`w-3 h-3 rounded-full ${connected ? 'bg-green-400' : 'bg-red-400'} animate-pulse`} />
        </div>
      </header>

      {/* Emergency Alert Banner */}
      <AnimatePresence>
        {emergencyAlert && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mb-6 overflow-hidden"
          >
            <div className="glass bg-red-500/20 border-red-500/50 rounded-xl p-4 flex items-center gap-3">
              <AlertTriangle className="w-6 h-6 text-red-400 animate-pulse" />
              <div>
                <p className="font-bold text-red-300">EMERGENCY ALERT</p>
                <p className="text-sm text-red-200/80">
                  Token {emergencyAlert.token} — {emergencyAlert.name} has been prioritized to the front of the queue.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Triage Form + Controls */}
        <div className="space-y-6">
          {/* Triage Form */}
          <GlassCard>
            <div className="p-6 space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Issue Token
              </h2>
              <div>
                <label className="block text-sm text-white/60 mb-1">Patient Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleIssueToken()}
                  placeholder="Enter patient name..."
                  className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-white/30 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm text-white/60 mb-1">Triage Level</label>
                <div className="grid grid-cols-3 gap-2">
                  {['Standard', 'Urgent', 'Emergency'].map((level) => (
                    <button
                      key={level}
                      onClick={() => setTriage(level)}
                      className={`px-3 py-2 rounded-xl border text-sm font-semibold transition-all ${
                        triage === level
                          ? level === 'Emergency'
                            ? 'bg-red-500/40 border-red-400/60 text-red-200'
                            : level === 'Urgent'
                            ? 'bg-amber-500/40 border-amber-400/60 text-amber-200'
                            : 'bg-blue-500/40 border-blue-400/60 text-blue-200'
                          : 'bg-white/5 border-white/10 text-white/50 hover:bg-white/10'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={handleIssueToken}
                disabled={!name.trim()}
                className="w-full btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4 inline mr-2" />
                Issue Token
              </button>
            </div>
          </GlassCard>

          {/* Avg Consultation — Read Only */}
          <GlassCard>
            <div className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Avg. Consultation Time
                </h3>
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                  isLiveAvg
                    ? 'bg-green-500/20 text-green-300 border border-green-400/30'
                    : 'bg-white/10 text-white/50 border border-white/20'
                }`}>
                  {isLiveAvg ? '● Live' : 'Default'}
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black">{backendAvg}</span>
                <span className="text-white/50">minutes</span>
              </div>
              <p className="text-xs text-white/40">
                {isLiveAvg
                  ? `Based on actual consultation times from ${totalServed} patients served today.`
                  : 'Using default estimate. Will update automatically as patients are served.'}
              </p>
            </div>
          </GlassCard>

          {/* Call Next CTA */}
          <motion.button
            onClick={handleCallNext}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.95 }}
            className="w-full py-6 rounded-2xl font-black text-xl tracking-wide text-white shadow-2xl transition-all"
            style={{
              background: 'linear-gradient(135deg, rgba(45,212,191,0.8), rgba(56,189,248,0.8))',
              boxShadow: '0 10px 40px rgba(45,212,191,0.3)',
            }}
          >
            <SkipForward className="w-6 h-6 inline mr-3" />
            CALL NEXT TOKEN
          </motion.button>

          {/* Currently Serving */}
          {currentlyServing && (
            <GlassCard className="border-teal-400/30">
              <div className="p-6 text-center">
                <p className="text-sm text-white/50 mb-1">Currently Serving</p>
                <p className="text-5xl font-black text-teal-300 text-glow">
                  #{currentlyServing.token}
                </p>
                <p className="text-lg font-semibold mt-2">{currentlyServing.name}</p>
                <TriageBadge level={currentlyServing.triage} />
              </div>
            </GlassCard>
          )}
        </div>

        {/* Middle Column: Active Queue */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Users className="w-5 h-5" />
              Active Queue
              <span className="text-sm font-normal text-white/50">(drag to reorder)</span>
            </h2>
            <button
              onClick={() => setShowAnalytics(!showAnalytics)}
              className="btn-glass flex items-center gap-2"
            >
              <BarChart3 className="w-4 h-4" />
              Analytics
              <ChevronRight className={`w-4 h-4 transition-transform ${showAnalytics ? 'rotate-90' : ''}`} />
            </button>
          </div>

          {/* Queue List with Reorder */}
          {active.length === 0 ? (
            <GlassCard className="p-12 text-center">
              <p className="text-white/40 text-lg">Queue is empty</p>
              <p className="text-white/30 text-sm mt-2">Issue a token to get started</p>
            </GlassCard>
          ) : (
            <Reorder.Group
              axis="y"
              values={reorderItems}
              onReorder={handleReorder}
              className="space-y-3"
            >
              <AnimatePresence mode="popLayout">
                {reorderItems.map((token, index) => {
                  const patient = getPatientByToken(token);
                  if (!patient) return null;
                  const isEmergency = patient.triage === 'Emergency';
                  // tick forces re-render every 30s so waiting time updates live
                  const waitMinutes = Math.floor(
                    (new Date() - new Date(patient.issued_at)) / 60000
                  ) + (tick - tick);
                  // Estimated serve time = now + (position × avg consultation)
                  const estServeDate = new Date(Date.now() + index * backendAvg * 60000);

                  return (
                    <Reorder.Item
                      key={patient.token}
                      value={patient.token}
                      onDragEnd={handleReorderCommit}
                      className="relative"
                    >
                      <motion.div
                        layout
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -100, transition: { duration: 0.3 } }}
                        ref={isEmergency ? emergencyRef : null}
                      >
                        <GlassCard
                          emergency={isEmergency}
                          className={`${isEmergency ? 'ring-2 ring-red-500/50' : ''}`}
                        >
                          <div className="p-4 flex items-center gap-4">
                            <div className="cursor-grab active:cursor-grabbing p-1">
                              <GripVertical className="w-5 h-5 text-white/30" />
                            </div>

                            <div className="w-14 h-14 rounded-xl bg-white/10 flex items-center justify-center flex-shrink-0">
                              <span className="text-2xl font-black">{patient.token}</span>
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-bold text-lg truncate">{patient.name}</h3>
                                <TriageBadge level={patient.triage} size="sm" />
                              </div>
                              <div className="flex items-center gap-3 text-sm text-white/50">
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {waitMinutes}m waiting
                                </span>
                                <span>•</span>
                                <span>
                                  Est. serve: {estServeDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <motion.button
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => handleHold(patient.token)}
                                className="p-2 rounded-lg bg-white/10 hover:bg-amber-500/20 border border-white/10 hover:border-amber-400/30 transition-colors"
                                title="Hold / No Show"
                              >
                                <Pause className="w-4 h-4 text-amber-300" />
                              </motion.button>
                            </div>
                          </div>
                        </GlassCard>
                      </motion.div>
                    </Reorder.Item>
                  );
                })}
              </AnimatePresence>
            </Reorder.Group>
          )}

          {/* On Hold Sidebar (inline at bottom) */}
          {onHold.length > 0 && (
            <div className="mt-8">
              <h3 className="text-lg font-semibold text-white/60 mb-3 flex items-center gap-2">
                <Pause className="w-4 h-4" />
                On Hold / No Show ({onHold.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <AnimatePresence>
                  {onHold.map((patient) => (
                    <motion.div
                      key={patient.token}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                    >
                      <GlassCard className="bg-white/5">
                        <div className="p-4 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-lg font-bold text-white/50">#{patient.token}</span>
                            <span className="font-medium">{patient.name}</span>
                            <TriageBadge level={patient.triage} size="sm" />
                          </div>
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => handleRestore(patient.token)}
                            className="p-2 rounded-lg bg-white/10 hover:bg-green-500/20 border border-white/10 hover:border-green-400/30 transition-colors"
                            title="Restore to Queue"
                          >
                            <Play className="w-4 h-4 text-green-300" />
                          </motion.button>
                        </div>
                      </GlassCard>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Analytics Drawer */}
      <AnimatePresence>
        {showAnalytics && (
          <motion.div
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-full md:w-[480px] z-40 glass-strong border-l border-white/20 shadow-2xl overflow-y-auto"
          >
            <div className="p-6 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Analytics Dashboard
                </h2>
                <button
                  onClick={() => setShowAnalytics(false)}
                  className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-2 gap-4">
                <GlassCard className="p-4 text-center">
                  <Users className="w-6 h-6 mx-auto mb-2 text-teal-400" />
                  <p className="text-3xl font-black">{totalServed}</p>
                  <p className="text-sm text-white/50">Patients Served Today</p>
                </GlassCard>
                <GlassCard className="p-4 text-center">
                  <Clock className="w-6 h-6 mx-auto mb-2 text-purple-400" />
                  <p className="text-3xl font-black">{backendAvg}m</p>
                  <p className="text-sm text-white/50">Avg. Consultation</p>
                </GlassCard>
                <GlassCard className="p-4 text-center">
                  <TrendingUp className="w-6 h-6 mx-auto mb-2 text-amber-400" />
                  <p className="text-3xl font-black">{active.length}</p>
                  <p className="text-sm text-white/50">Currently Waiting</p>
                </GlassCard>
                <GlassCard className="p-4 text-center">
                  <Phone className="w-6 h-6 mx-auto mb-2 text-rose-400" />
                  <p className="text-3xl font-black">{onHold.length}</p>
                  <p className="text-sm text-white/50">On Hold / No Show</p>
                </GlassCard>
              </div>

              {/* Hourly Chart */}
              <div>
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  Peak Busy Hours
                </h3>
                <GlassCard className="p-4">
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={hourlyData}>
                      <XAxis
                        dataKey="hour"
                        stroke="rgba(255,255,255,0.3)"
                        tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 12 }}
                      />
                      <YAxis
                        stroke="rgba(255,255,255,0.3)"
                        tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 12 }}
                      />
                      <Tooltip
                        contentStyle={{
                          background: 'rgba(15,23,42,0.9)',
                          border: '1px solid rgba(255,255,255,0.2)',
                          borderRadius: '12px',
                          color: '#fff',
                        }}
                      />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        {hourlyData.map((_, i) => (
                          <Cell key={i} fill={colors.chart} fillOpacity={0.6 + (i % 3) * 0.2} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </GlassCard>
              </div>

              {/* Actual vs Estimated */}
              <div>
                <h3 className="font-semibold mb-4">Actual vs. Estimated Time</h3>
                <GlassCard className="p-4">
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-white/60">Estimated Avg.</span>
                        <span className="font-bold">{backendAvg} min</span>
                      </div>
                      <div className="h-3 bg-white/10 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full rounded-full bg-blue-400/60"
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min((backendAvg / 60) * 100, 100)}%` }}
                          transition={{ duration: 1 }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-white/60">Actual Avg. (Today)</span>
                        <span className="font-bold">{state?.avg_actual_time || '--'} min</span>
                      </div>
                      <div className="h-3 bg-white/10 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full rounded-full bg-teal-400/60"
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(((state?.avg_actual_time || 0) / 60) * 100, 100)}%` }}
                          transition={{ duration: 1 }}
                        />
                      </div>
                    </div>
                  </div>
                </GlassCard>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
