import { useState, useEffect, useRef, useCallback } from 'react';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws';

export function useWebSocket() {
  const [state, setState] = useState(null);
  const [connected, setConnected] = useState(false);
  const [lastAnnouncement, setLastAnnouncement] = useState(null);
  const [emergencyAlert, setEmergencyAlert] = useState(null);
  const [queueCleared, setQueueCleared] = useState(false);
  const [theme, setTheme] = useState('calm');
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);

  const connect = useCallback(() => {
    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        // Subscribe to all updates
        ws.send(JSON.stringify({ type: 'subscribe', payload: { view: 'all' } }));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          switch (msg.type) {
            case 'state':
              setState(msg.payload);
              setQueueCleared(false);
              break;
            case 'announce':
              setLastAnnouncement(msg.payload);
              break;
            case 'emergency_alert':
              setEmergencyAlert(msg.payload);
              setTimeout(() => setEmergencyAlert(null), 5000);
              break;
            case 'queue_cleared':
              setQueueCleared(true);
              break;
            case 'theme_shift':
              setTheme(msg.payload.theme);
              break;
            default:
              break;
          }
        } catch (e) {
          console.error('WS message parse error', e);
        }
      };

      ws.onclose = () => {
        setConnected(false);
        reconnectTimeoutRef.current = setTimeout(connect, 3000);
      };

      ws.onerror = () => {
        ws.close();
      };
    } catch (e) {
      reconnectTimeoutRef.current = setTimeout(connect, 3000);
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [connect]);

  const send = useCallback((type, payload = {}) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, payload }));
    }
  }, []);

  return { state, connected, lastAnnouncement, emergencyAlert, queueCleared, theme, send };
}
