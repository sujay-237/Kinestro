import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useWebSocket } from './hooks/useWebSocket';
import { BackgroundCanvas, FloatingShapes } from './components/BackgroundCanvas';
import { ConfettiCelebration } from './components/ConfettiCelebration';
import { AudioAnnouncer } from './components/AudioAnnouncer';
import { DashboardView } from './views/DashboardView';
import { ReceptionistView } from './views/ReceptionistView';
import { PatientView } from './views/PatientView';
import { DoctorWidget } from './widgets/DoctorWidget';

function App() {
  const {
    state,
    connected,
    lastAnnouncement,
    emergencyAlert,
    queueCleared,
    theme,
    send,
  } = useWebSocket();

  return (
    <BrowserRouter>
      <div className="relative min-h-screen text-white overflow-hidden">
        <BackgroundCanvas theme={theme} />
        <FloatingShapes />

        <AudioAnnouncer
          announcement={lastAnnouncement}
          emergency={emergencyAlert}
        />
        <ConfettiCelebration trigger={queueCleared} />

        {!connected && (
          <div className="fixed top-4 right-4 z-50 glass px-4 py-2 text-sm text-amber-300 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            Reconnecting...
          </div>
        )}

        <Routes>
          <Route
            path="/receptionist"
            element={
              <ReceptionistView
                state={state}
                send={send}
                connected={connected}
                emergencyAlert={emergencyAlert}
              />
            }
          />
          <Route
            path="/patient"
            element={
              <PatientView
                state={state}
                send={send}
                lastAnnouncement={lastAnnouncement}
                emergencyAlert={emergencyAlert}
              />
            }
          />
          <Route
            path="/"
            element={
              <DashboardView
                state={state}
                connected={connected}
                emergencyAlert={emergencyAlert}
              />
            }
          />
        </Routes>

        <DoctorWidget send={send} state={state} />
      </div>
    </BrowserRouter>
  );
}

export default App;
