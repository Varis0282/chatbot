"use client";

import { create } from "zustand";
import { v4 as uuidv4 } from "uuid";
import { ChatMessage, ChatSession } from "@/lib/types";
import {
  clearActiveId,
  clearSessionsStorage,
  loadActiveId,
  loadSessions,
  saveActiveId,
  saveSessions,
} from "@/lib/storage";

type ChatState = {
  sessions: ChatSession[];
  activeId: string | null;
  hydrated: boolean;
  hydrate: () => void;
  createSession: (title?: string) => string;
  setActive: (id: string) => void;
  deleteSession: (id: string) => void;
  clearSessions: () => void;
  addMessage: (sessionId: string, message: ChatMessage) => void;
  updateMessage: (sessionId: string, messageId: string, updater: (m: ChatMessage) => ChatMessage) => void;
  updateSessionTitle: (sessionId: string, title: string) => void;
};

// Debounced sync timers per session
const syncTimers = new Map<string, number>();

function scheduleSync(session: ChatSession) {
  const existing = syncTimers.get(session.id);
  if (existing) {
    clearTimeout(existing);
  }
  const timeoutId = (setTimeout(() => {
    fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(session),
    }).catch(() => {});
  }, 800) as unknown) as number;
  syncTimers.set(session.id, timeoutId);
}

export const useChatStore = create<ChatState>((set, get) => ({
  sessions: [],
  activeId: null,
  hydrated: false,
  hydrate: () => {
    if (get().hydrated) return;
    const sessions = loadSessions();
    const activeId = loadActiveId();
    set({ sessions, activeId, hydrated: true });
    // try to fetch from server and merge
    fetch("/api/sessions")
      .then((r) => (r.ok ? r.json() : null))
      .then((remote) => {
        if (!remote) return;
        const localById = new Map<string, ChatSession>(sessions.map((s) => [s.id, s]));
        const merged: ChatSession[] = [];
        for (const s of remote as ChatSession[]) {
          const local = localById.get(s.id);
          if (!local) {
            merged.push(s);
          } else {
            merged.push(local.updatedAt > s.updatedAt ? local : s);
            localById.delete(s.id);
          }
        }
        for (const leftover of localById.values()) merged.push(leftover);
        saveSessions(merged);
        set({ sessions: merged });
      })
      .catch(() => {});
  },
  createSession: (title?: string) => {
    const id = uuidv4();
    const now = Date.now();
    const session: ChatSession = { id, title: title ?? "New Chat", createdAt: now, updatedAt: now, messages: [] };
    const sessions = [session, ...get().sessions];
    saveSessions(sessions);
    saveActiveId(id);
    set({ sessions, activeId: id });
    return id;
  },
  setActive: (id: string) => {
    saveActiveId(id);
    set({ activeId: id });
  },
  deleteSession: (id: string) => {
    const sessions = get().sessions.filter((s) => s.id !== id);
    let activeId = get().activeId;
    if (activeId === id) activeId = sessions[0]?.id ?? null;
    saveSessions(sessions);
    if (activeId) saveActiveId(activeId);
    set({ sessions, activeId });
    // best-effort server delete
    fetch(`/api/sessions/${id}`, { method: "DELETE" }).catch(() => {});
  },
  clearSessions: () => {
    clearSessionsStorage();
    clearActiveId();
    set({ sessions: [], activeId: null });
  },
  addMessage: (sessionId, message) => {
    const sessions = get().sessions.map((s) =>
      s.id === sessionId
        ? { ...s, messages: [...s.messages, message], updatedAt: Date.now() }
        : s
    );
    saveSessions(sessions);
    set({ sessions });
    const session = sessions.find((s) => s.id === sessionId);
    if (session) {
      // debounced sync
      scheduleSync(session);
    }
  },
  updateMessage: (sessionId, messageId, updater) => {
    const sessions = get().sessions.map((s) => {
      if (s.id !== sessionId) return s;
      const messages = s.messages.map((m) => (m.id === messageId ? updater(m) : m));
      return { ...s, messages, updatedAt: Date.now() };
    });
    saveSessions(sessions);
    set({ sessions });
    const session = sessions.find((s) => s.id === sessionId);
    if (session) {
      scheduleSync(session);
    }
  },
  updateSessionTitle: (sessionId, title) => {
    const sessions = get().sessions.map((s) => (s.id === sessionId ? { ...s, title, updatedAt: Date.now() } : s));
    saveSessions(sessions);
    set({ sessions });
    const session = sessions.find((s) => s.id === sessionId);
    if (session) {
      scheduleSync(session);
    }
  },
}));


