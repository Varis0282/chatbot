"use client";

import { useEffect, useState } from "react";
import { useChatStore } from "@/store/chat";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { saveSessions } from "@/lib/storage";
import { buildSeedSessions } from "@/lib/seed";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type SidebarPanelProps = {
  className?: string;
};

export function SidebarPanel({ className }: SidebarPanelProps) {
  const { sessions, activeId, setActive, createSession, deleteSession, hydrate } = useChatStore();

  useEffect(() => {
    hydrate();
    const st = useChatStore.getState();
    if (st.sessions.length === 0) {
      const seeded = buildSeedSessions();
      saveSessions(seeded);
      st.hydrate();
    }
  }, [hydrate, createSession]);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [targetId, setTargetId] = useState<string | null>(null);

  function openConfirm(id: string) {
    setTargetId(id);
    setConfirmOpen(true);
  }

  function onConfirmDelete() {
    if (targetId) deleteSession(targetId);
    setConfirmOpen(false);
    setTargetId(null);
  }

  const emptyState = sessions.length === 0;

  return (
    <aside
      className={`hidden h-full w-80 flex-col border-r border-zinc-900/60 bg-black/90 px-4 py-6 text-white shadow-2xl sm:flex ${className || ""}`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-zinc-500">Sessions</p>
          <p className="text-lg font-semibold">Your Threads</p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          className="bg-white text-black hover:bg-zinc-200"
          onClick={() => createSession("New Chat")}
        >
          New
        </Button>
      </div>
      <ScrollArea className="mt-6 flex-1 pr-3">
        {emptyState ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 p-6 text-sm text-zinc-400">
            No history yet. Start crafting your first chat on the right.
          </div>
        ) : (
          <div className="space-y-3">
            {sessions.map((s) => (
              <div
                key={s.id}
                className={`group flex items-center justify-between rounded-2xl border border-transparent px-3 py-2 text-sm transition hover:border-zinc-800 ${
                  activeId === s.id ? "border-zinc-800 bg-zinc-900/70" : ""
                }`}
              >
                <button className="flex-1 text-left text-white" onClick={() => setActive(s.id)}>
                  <div className="line-clamp-2 text-sm font-medium">{s.title}</div>
                  <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Tap to open</p>
                </button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="opacity-0 transition group-hover:opacity-100"
                  onClick={() => openConfirm(s.id)}
                >
                  Delete
                </Button>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="bg-black text-white">
          <DialogHeader>
            <DialogTitle>Delete session?</DialogTitle>
            <DialogDescription>This cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" size="sm">
                Cancel
              </Button>
            </DialogClose>
            <Button size="sm" onClick={onConfirmDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </aside>
  );
}

