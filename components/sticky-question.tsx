import React from "react";

export function StickyQuestion({ question }: { question: string }) {
  return (
    <div className="sticky top-0 z-10 -mx-4 px-4 py-2 bg-white/90 backdrop-blur border-b border-zinc-200">
      <div className="max-w-2xl text-sm font-medium truncate">{question}</div>
    </div>
  );
}


