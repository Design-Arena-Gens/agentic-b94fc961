import { useEffect, useState } from 'react';
import { v4 as uuid } from 'uuid';

const SESSION_STORAGE_KEY = 'agentic-session-id';

export function useSessionId() {
  const [sessionId, setSessionId] = useState(() => {
    const existing = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (existing) return existing;
    const newId = uuid();
    window.localStorage.setItem(SESSION_STORAGE_KEY, newId);
    return newId;
  });

  useEffect(() => {
    if (!sessionId) {
      const newId = uuid();
      setSessionId(newId);
      window.localStorage.setItem(SESSION_STORAGE_KEY, newId);
    }
  }, [sessionId]);

  return sessionId;
}
