import { ChatSession } from "./types";

const SESSIONS_KEY = "ai_chat_sessions_v1";
const ACTIVE_KEY = "ai_chat_active_session_v1";

export function loadSessions(): ChatSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    return raw ? (JSON.parse(raw) as ChatSession[]) : [];
  } catch {
    return [];
  }
}

export function saveSessions(sessions: ChatSession[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

export function clearSessionsStorage() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SESSIONS_KEY);
}

export function loadActiveId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACTIVE_KEY);
}

export function saveActiveId(id: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(ACTIVE_KEY, id);
}

export function clearActiveId() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ACTIVE_KEY);
}


