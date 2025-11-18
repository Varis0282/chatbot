"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useChatStore } from "@/store/chat";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { StickyQuestion } from "@/components/sticky-question";
import { ChatMessage, Artifact } from "@/lib/types";
import { mockStream } from "@/lib/stream";
import { useMutation } from "@tanstack/react-query";
import { Copy, Pencil, RefreshCw } from "lucide-react";
import { marked } from "marked";
import { v4 as uuidv4 } from "uuid";
import { Autocomplete } from "@/components/autocomplete";

function renderMarkdown(md: string) {
  const html = marked(md, { breaks: true });
  return { __html: html };
}

function extractCodeArtifacts(markdown: string): Artifact[] {
  const artifacts: Artifact[] = [];
  const fence = /```(?:([a-zA-Z0-9_+-]+))?\n([\s\S]*?)```/g;
  let match: RegExpExecArray | null;
  while ((match = fence.exec(markdown)) !== null) {
    const lang = match[1] || undefined;
    const content = match[2] || "";
    artifacts.push({ id: uuidv4(), kind: "code", title: lang ? `${lang}` : "Code", content });
  }
  return artifacts;
}

function stripCodeFences(markdown: string): string {
  return markdown.replace(/```[\s\S]*?```/g, "").trim();
}

function ChatEmptyState() {
  return (
    <div className="flex h-full flex-col items-center justify-center rounded-3xl border border-zinc-900/50 bg-black p-10 text-center text-zinc-200 shadow-inner">
      <p className="text-lg font-semibold uppercase tracking-[0.3em] text-white">
        Start a conversation
      </p>
      <p className="mt-3 text-sm text-zinc-400">
        Ask anything about your workspace, architecture, or design systems. We will keep the thread here.
      </p>
    </div>
  );
}

type ChatPanelProps = {
  className?: string;
};

export function ChatPanel({ className }: ChatPanelProps) {
  const { sessions, activeId, addMessage, updateMessage, updateSessionTitle, createSession, setActive, hydrate } =
    useChatStore();
  const session = useMemo(() => sessions.find((s) => s.id === activeId) || null, [sessions, activeId]);
  const [input, setInput] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedArtifactId, setExpandedArtifactId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    hydrate();
    if (!useChatStore.getState().activeId) {
      const id = createSession("New Chat");
      setActive(id);
    }
  }, [hydrate, createSession, setActive]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [session?.messages.length]);

  const streamReply = useMutation({
    mutationFn: async (userText: string) => {
      if (!session) return;
      const userMsg: ChatMessage = {
        id: uuidv4(),
        role: "user",
        content: userText,
        createdAt: Date.now(),
      };
      addMessage(session.id, userMsg);

      const assistantMsgId = uuidv4();
      const assistantMsg: ChatMessage = {
        id: assistantMsgId,
        role: "assistant",
        content: "",
        createdAt: Date.now(),
        artifacts: [],
      };
      addMessage(session.id, assistantMsg);

      let usedNetwork = false;
      try {
        usedNetwork = true;
        const resp = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [
              { role: "system", content: "You are a helpful assistant." },
              ...session.messages.map((m) => ({ role: m.role, content: m.content })),
              { role: "user", content: userText },
            ],
          }),
        });
        if (!resp.ok || !resp.body) throw new Error("stream error");

        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let built = "";
        let buffer = "";
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split("\n\n");
          buffer = parts.pop() || "";
          for (const part of parts) {
            const line = part.trim();
            if (!line.startsWith("data:")) continue;
            const json = line.replace(/^data:\s*/, "");
            if (json === "[DONE]") continue;
            try {
              const payload = JSON.parse(json);
              const token = payload?.choices?.[0]?.delta?.content || "";
              if (token) {
                built += token;
                updateMessage(session.id, assistantMsgId, (m) => ({ ...m, content: built }));
              }
            } catch {
              continue;
            }
          }
        }
      } catch {
        if (!usedNetwork) return;
        const longText = `Here is an in-depth response with steps and a code artifact.\n\n1. Outline the idea.\n2. Provide details.\n3. Offer code example.`;
        let built = "";
        for await (const chunk of mockStream(longText)) {
          built += chunk;
          updateMessage(session.id, assistantMsgId, (m) => ({ ...m, content: built }));
        }
      }

      if (session.title === "New Chat" && session.messages.length <= 1) {
        updateSessionTitle(session.id, userText.slice(0, 40));
      }
    },
  });

  const onSend = () => {
    const text = input.trim();
    if (!text || !session) return;
    setInput("");
    streamReply.mutate(text);
  };

  const onRegenerate = (userMsg: ChatMessage) => {
    if (!session) return;
    streamReply.mutate(userMsg.content);
  };

  const onCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // no-op
    }
  };

  if (!session) {
    return <ChatEmptyState />;
  }

  const showEmptyState = session.messages.length === 0;

  return (
    <div className={`flex min-h-[calc(100vh-96px)] w-full flex-col bg-black px-4 text-white ${className || ""}`}>
      <div className="flex flex-1 flex-col">
        <div className="h-3" />
        {session.messages.length ? (
          <StickyQuestion
            question={session.messages.filter((m) => m.role === "user").slice(-1)[0]?.content || ""}
          />
        ) : (
          <p className="text-sm uppercase tracking-[0.3em] text-zinc-500">No question yet</p>
        )}
        <div ref={scrollRef as any} className="flex-1 overflow-y-auto pt-2">
          {showEmptyState ? (
            <ChatEmptyState />
          ) : (
            <div className="space-y-8">
              {session.messages.map((m) => (
                <div key={m.id} className="space-y-2 rounded-3xl bg-zinc-900/40 p-4 shadow-lg ring-1 ring-zinc-800/60">
                  <div className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                    {m.role === "user" ? "You" : "Assistant"}
                  </div>
                  <div className={m.role === "user" ? "text-white" : "prose prose-invert max-w-none"}>
                    {editingId === m.id ? (
                      <div className="space-y-2">
                        <Textarea
                          value={m.content}
                          onChange={(e) =>
                            useChatStore
                              .getState()
                              .updateMessage(session!.id, m.id, () => ({ ...m, content: e.target.value }))
                          }
                        />
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => setEditingId(null)}>
                            Done
                          </Button>
                        </div>
                      </div>
                    ) : m.role === "assistant" ? (
                      <div>
                        {m.content ? (
                          <div dangerouslySetInnerHTML={renderMarkdown(stripCodeFences(m.content))} />
                        ) : (
                          <div className="space-y-2">
                            <Skeleton className="h-4 w-1/2" />
                            <Skeleton className="h-4 w-2/3" />
                            <Skeleton className="h-4 w-1/3" />
                          </div>
                        )}
                        {extractCodeArtifacts(m.content).map((a) => (
                          <div key={a.id} className="mt-3 rounded-2xl border border-zinc-800 bg-black">
                            <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800/70">
                              <div className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-400">
                                {a.title || a.kind}
                              </div>
                              <div className="space-x-2">
                                <Button size="sm" variant="outline" onClick={() => setExpandedArtifactId(a.id)}>
                                  Expand
                                </Button>
                                <Button size="sm" variant="ghost" onClick={() => onCopy(a.content)}>
                                  Copy
                                </Button>
                              </div>
                            </div>
                            <div
                              className="p-3 text-xs overflow-x-auto prose prose-invert max-w-none"
                              dangerouslySetInnerHTML={renderMarkdown("```\n" + a.content + "\n```")}
                            />
                            {expandedArtifactId === a.id ? (
                              <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur">
                                <div className="mx-auto mt-10 max-w-5xl rounded-3xl bg-zinc-950 p-6 ring-1 ring-zinc-800">
                                  <div className="flex items-center justify-between">
                                    <div className="text-sm font-semibold uppercase tracking-[0.3em] text-white">
                                      {a.title || "Artifact"}
                                    </div>
                                    <Button variant="outline" onClick={() => setExpandedArtifactId(null)}>
                                      Close
                                    </Button>
                                  </div>
                                  <div
                                    className="mt-4 h-[70vh] overflow-auto rounded-2xl border border-zinc-800 p-4 text-sm"
                                    dangerouslySetInnerHTML={renderMarkdown("```\n" + a.content + "\n```")}
                                  />
                                </div>
                              </div>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="whitespace-pre-wrap">{m.content}</div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => onCopy(m.content)}>
                      <Copy className="mr-1 h-4 w-4" /> Copy
                    </Button>
                    {m.role === "assistant" ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          onRegenerate(
                            session!.messages.find((mm) => mm.role === "user" && mm.createdAt <= m.createdAt) || m
                          )
                        }
                      >
                        <RefreshCw className="mr-1 h-4 w-4" /> Regenerate
                      </Button>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={() => setEditingId(m.id)}>
                        <Pencil className="mr-1 h-4 w-4" /> Edit
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="h-4" />
      </div>
      <div className="sticky bottom-0 bg-black pb-4 pt-2">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <Autocomplete value={input} onChange={setInput} placeholder="Ask anything..." className="bg-zinc-900 border-zinc-800 text-white" />
          </div>
          <Button className="bg-white text-black hover:bg-zinc-200" onClick={onSend}>
            Send
          </Button>
        </div>
        {streamReply.isPending ? (
          <div className="mt-2 text-xs uppercase tracking-[0.3em] text-zinc-500">Thinking…</div>
        ) : null}
      </div>
    </div>
  );
}

