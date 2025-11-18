import { ChatMessage, ChatSession } from "@/lib/types";
import { v4 as uuidv4 } from "uuid";

export function buildSeedSessions(): ChatSession[] {
  const now = Date.now();
  const makeMsg = (role: "user" | "assistant", content: string): ChatMessage => ({ id: uuidv4(), role, content, createdAt: now });
  const long =
    "This is a long assistant response designed to test sticky headers.\n" +
    Array(40).fill("More content to scroll…").join("\n");

  return [
    {
      id: uuidv4(),
      title: "What is React Query?",
      createdAt: now,
      updatedAt: now,
      messages: [
        makeMsg("user", "What is React Query and why use it?"),
        makeMsg("assistant", long),
      ],
    },
    {
      id: uuidv4(),
      title: "Explain streaming UIs",
      createdAt: now,
      updatedAt: now,
      messages: [
        makeMsg("user", "How do I implement token streaming in UI?"),
        makeMsg("assistant", long),
      ],
    },
    {
      id: uuidv4(),
      title: "Perplexity-style sticky header",
      createdAt: now,
      updatedAt: now,
      messages: [
        makeMsg("user", "Replicate sticky question behavior."),
        makeMsg("assistant", long),
      ],
    },
  ];
}


