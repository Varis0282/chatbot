import { NextRequest } from "next/server";

export const runtime = "nodejs";

// Mock search results
const MOCK_RESULTS = [
  "What is React Query?",
  "How to use TypeScript with Next.js",
  "Best practices for MongoDB",
  "Implementing streaming responses",
  "Dark mode toggle in React",
  "Debouncing API calls",
  "Zustand state management",
  "Server-side rendering",
  "Client-side caching",
  "Autocomplete implementation",
  "Keyboard navigation",
  "Character highlighting",
  "Mentions in chat",
  "Sidebar navigation",
  "Sticky headers",
];

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get("q") || "";
  if (!query.trim()) {
    return Response.json([]);
  }

  const lowerQuery = query.toLowerCase();
  const results = MOCK_RESULTS.filter((item) =>
    item.toLowerCase().includes(lowerQuery)
  )
    .slice(0, 5)
    .map((item) => ({ text: item, query }));

  // Simulate network delay
  await new Promise((r) => setTimeout(r, 100));

  return Response.json(results);
}
