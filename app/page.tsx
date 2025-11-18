import { Suspense } from "react";
import { CommandMenu } from "@/features/command-menu/command-menu";
import { SidebarPanel } from "@/features/sidebar/sidebar-panel";
import { ChatPanel } from "@/features/chat/chat-panel";
import { ErrorBoundary } from "@/components/error-boundary";

function SidebarSkeleton() {
  return (
    <div className="hidden h-full w-full max-w-80 animate-pulse flex-col border-r border-white/5 bg-black/70 p-6 sm:flex">
      <div className="h-6 w-24 rounded-full bg-white/10" />
      <div className="mt-6 space-y-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="h-12 rounded-2xl bg-white/5" />
        ))}
      </div>
    </div>
  );
}

function ChatSkeleton() {
  return (
    <div className="flex flex-1 flex-col bg-black px-4 py-6 text-white">
      <div className="h-6 w-32 rounded-full bg-white/10" />
      <div className="mt-6 space-y-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-32 rounded-3xl bg-white/5" />
        ))}
      </div>
    </div>
  );
}

function ChatErrorState() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center bg-black text-center text-white">
      <p className="text-xl font-semibold uppercase tracking-[0.3em]">Something broke</p>
      <p className="mt-2 text-sm text-zinc-400">Refresh the page or open a new chat session.</p>
    </div>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-black text-white">
      <CommandMenu />
      <div className="flex flex-1 flex-col sm:flex-row" style={{ minHeight: "calc(100vh - 88px)" }}>
        <Suspense fallback={<SidebarSkeleton />}>
          <SidebarPanel />
        </Suspense>
        <main className="flex-1 border-t border-white/5 sm:border-l sm:border-t-0 sm:border-white/5">
          <Suspense fallback={<ChatSkeleton />}>
            <ErrorBoundary fallback={<ChatErrorState />}>
              <ChatPanel />
            </ErrorBoundary>
          </Suspense>
        </main>
      </div>
    </div>
  );
}
