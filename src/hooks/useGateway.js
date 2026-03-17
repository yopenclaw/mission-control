import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchHealth, fetchStatus, fetchPresence } from '../lib/api';

export function useGateway(intervalMs = 15000) {
  const [health, setHealth] = useState(null);
  const [status, setStatus] = useState(null);
  const [presence, setPresence] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const failCount = useRef(0);

  const refresh = useCallback(async () => {
    try {
      const [h, s, p] = await Promise.all([
        fetchHealth(),
        fetchStatus(),
        fetchPresence(),
      ]);
      // Only update state if we got real data — keep old data on null
      if (h) setHealth(h);
      if (s) setStatus(s);
      if (Array.isArray(p) && p.length > 0) setPresence(p);
      if (h || s) {
        setError(null);
        setLastUpdate(Date.now());
        failCount.current = 0;
      } else {
        failCount.current++;
        setError(`Gateway not responding (attempt ${failCount.current})`);
      }
    } catch (e) {
      failCount.current++;
      setError(`${e.message} (attempt ${failCount.current})`);
      // Don't clear existing data on error — keep showing stale data
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, intervalMs);
    return () => clearInterval(id);
  }, [refresh, intervalMs]);

  return { health, status, presence, loading, error, lastUpdate, refresh };
}
