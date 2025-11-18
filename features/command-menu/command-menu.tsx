"use client";

import { useEffect, useMemo, useState } from "react";
import { useChatStore } from "@/store/chat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type CommandAction = {
  id: string;
  label: string;
  description: string;
  shortcut: string;
  run: () => void;
};

export function CommandMenu() {
  const createSession = useChatStore((state) => state.createSession);
  const clearSessions = useChatStore((state) => state.clearSessions);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const baseActions = useMemo<CommandAction[]>(
    () => [
      {
        id: "new-chat",
        label: "New Chat",
        description: "Start a blank conversation thread.",
        shortcut: "N",
        run: () => {
          createSession("New Chat");
        },
      },
      {
        id: "clear-history",
        label: "Clear History",
        description: "Remove every stored conversation.",
        shortcut: "⌘⌫",
        run: () => {
          const confirmClear = window.confirm("Delete all sessions? This cannot be undone.");
          if (confirmClear) {
            clearSessions();
          }
        },
      },
      {
        id: "settings",
        label: "Settings",
        description: "Theme & accessibility preferences.",
        shortcut: "S",
        run: () => {
          setSettingsOpen(true);
        },
      },
    ],
    [clearSessions, createSession]
  );

  const filteredActions = useMemo(() => {
    const q = query.toLowerCase();
    return baseActions.filter((action) => action.label.toLowerCase().includes(q) || action.description.toLowerCase().includes(q));
  }, [baseActions, query]);

  useEffect(() => {
    function handleGlobalKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => {
          if (!prev) setQuery("");
          return !prev;
        });
      }
    }
    window.addEventListener("keydown", handleGlobalKey);
    return () => window.removeEventListener("keydown", handleGlobalKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    function handleListKey(event: KeyboardEvent) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((prev) => (prev + 1) % Math.max(filteredActions.length, 1));
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((prev) => (prev - 1 + Math.max(filteredActions.length, 1)) % Math.max(filteredActions.length, 1));
      } else if (event.key === "Enter") {
        event.preventDefault();
        const action = filteredActions[activeIndex];
        if (action) {
          action.run();
          setOpen(false);
        }
      } else if (event.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", handleListKey);
    return () => window.removeEventListener("keydown", handleListKey);
  }, [activeIndex, filteredActions, open]);

  useEffect(() => {
    if (open) {
      setActiveIndex(0);
    }
  }, [open, query]);

  function handleSelect(action: CommandAction) {
    action.run();
    setOpen(false);
  }

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-white/10 bg-black/80 px-4 py-4 text-white backdrop-blur">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-zinc-500">Studio</p>
            <p className="text-lg font-semibold">System Chat Console</p>
          </div>
          <Button
            variant="outline"
            className="w-full border-white/20 bg-transparent text-white hover:bg-white hover:text-black sm:w-auto"
            onClick={() => setOpen(true)}
          >
            Command Menu <span className="ml-3 rounded-md border border-white/20 px-2 py-0.5 text-xs text-zinc-200">⌘K</span>
          </Button>
        </div>
      </header>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-full max-w-xl border border-white/10 bg-black text-white">
          <DialogHeader>
            <DialogTitle>Command Menu</DialogTitle>
            <DialogDescription>Use ↑ ↓ to navigate, ↩ to run, Esc to close.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              autoFocus
              placeholder="Search actions..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="border-white/20 bg-zinc-900 text-white placeholder:text-zinc-600"
            />
            <div className="max-h-60 overflow-y-auto rounded-2xl border border-white/10">
              {filteredActions.length === 0 ? (
                <div className="p-6 text-sm text-zinc-500">No actions match “{query}”.</div>
              ) : (
                <ul>
                  {filteredActions.map((action, idx) => (
                    <li key={action.id}>
                      <button
                        onClick={() => handleSelect(action)}
                        onMouseEnter={() => setActiveIndex(idx)}
                        className={`flex w-full items-center justify-between px-4 py-3 text-left transition ${
                          idx === activeIndex ? "bg-white text-black" : "hover:bg-white/10"
                        }`}
                      >
                        <div>
                          <p className="text-sm font-semibold">{action.label}</p>
                          <p className="text-xs text-zinc-400">{action.description}</p>
                        </div>
                        <kbd className="rounded-md border border-current px-2 py-1 text-xs">{action.shortcut}</kbd>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="w-full max-w-md border border-white/10 bg-black text-white">
          <DialogHeader>
            <DialogTitle>Settings</DialogTitle>
            <DialogDescription>Adjust the studio experience.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-sm text-zinc-300">
            <div className="flex items-center justify-between">
              <p>High-contrast mode</p>
              <span className="rounded-full border border-white/30 px-3 py-1 text-xs text-zinc-200">Default</span>
            </div>
            <div className="flex items-center justify-between">
              <p>Streaming speed</p>
              <span className="rounded-full border border-white/30 px-3 py-1 text-xs text-zinc-200">Auto</span>
            </div>
            <div className="flex items-center justify-between">
              <p>Notification sounds</p>
              <span className="rounded-full border border-white/30 px-3 py-1 text-xs text-zinc-200">Off</span>
            </div>
            <p className="text-xs text-zinc-500">
              Detailed preferences can be wired to a backend later. These placeholders document the intended configuration surface.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

