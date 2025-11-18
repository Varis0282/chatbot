export type MessageRole = "user" | "assistant" | "system";

export type Artifact = {
  id: string;
  kind: "code" | "markdown";
  title?: string;
  content: string;
};

export type ChatMessage = {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: number;
  artifacts?: Artifact[];
};

export type ChatSession = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
};


