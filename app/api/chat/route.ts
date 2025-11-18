import { NextRequest } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return new Response("GROQ_API_KEY not set", { status: 500 });
  }

  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.messages)) {
    return new Response("Invalid body", { status: 400 });
  }

  const groqReq = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "llama-3.1-8b-instant",
      stream: true,
      temperature: 0.2,
      messages: body.messages,
    }),
  });

  if (!groqReq.ok || !groqReq.body) {
    const text = await groqReq.text().catch(() => "");
    return new Response(text || "Upstream error", { status: 502 });
  }

  const stream = new ReadableStream({
    async start(controller) {
      const reader = groqReq.body!.getReader();
      const decoder = new TextDecoder();
      const encoder = new TextEncoder();
      let buffer = "";
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          // Pass through to client
          controller.enqueue(encoder.encode(chunk));

          // Parse and log SSE data lines for debugging
          buffer += chunk;
          const parts = buffer.split("\n\n");
          buffer = parts.pop() || "";
          for (const part of parts) {
            const line = part.trim();
            if (!line.startsWith("data:")) continue;
            const json = line.replace(/^data:\s*/, "");
            if (json === "[DONE]") continue;
            try {
              const payload = JSON.parse(json);
              const delta = payload?.choices?.[0]?.delta;
              const token: string | undefined = delta?.content ?? delta?.role ?? undefined;
            } catch (e) {
              console.warn("[groq parse error]", e);
            }
          }
        }
      } catch (err) {
        controller.error(err);
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}


