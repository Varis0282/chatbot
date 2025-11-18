import { NextRequest } from "next/server";

export const runtime = "nodejs";

// Generate 1M placeholder names (we'll simulate this efficiently)
function generateNames(count: number): string[] {
  const firstNames = [
    "Alex", "Jordan", "Taylor", "Morgan", "Casey", "Riley", "Avery", "Quinn",
    "Blake", "Cameron", "Dakota", "Drew", "Emery", "Finley", "Harper", "Hayden",
    "Jamie", "Kai", "Logan", "Micah", "Noah", "Parker", "Peyton", "Reese",
    "River", "Rowan", "Sage", "Skylar", "Tatum", "Winter", "Zion", "Zoe",
  ];
  const lastNames = [
    "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis",
    "Rodriguez", "Martinez", "Hernandez", "Lopez", "Wilson", "Anderson", "Thomas",
    "Taylor", "Moore", "Jackson", "Martin", "Lee", "Thompson", "White", "Harris",
    "Sanchez", "Clark", "Ramirez", "Lewis", "Robinson", "Walker", "Young",
  ];

  const names: string[] = [];
  for (let i = 0; i < count; i++) {
    const first = firstNames[Math.floor(Math.random() * firstNames.length)];
    const last = lastNames[Math.floor(Math.random() * lastNames.length)];
    names.push(`${first} ${last}`);
  }
  return names;
}

// Cache generated names (simulate 1M in memory)
let CACHED_NAMES: string[] | null = null;

function getNames() {
  if (!CACHED_NAMES) {
    CACHED_NAMES = generateNames(1000000);
  }
  return CACHED_NAMES;
}

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get("q") || "";
  if (!query.trim()) {
    return Response.json([]);
  }

  const lowerQuery = query.toLowerCase();
  const allNames = getNames();

  // Efficient search: filter and limit
  const results = allNames
    .filter((name) => name.toLowerCase().includes(lowerQuery))
    .slice(0, 10)
    .map((name) => ({ name, query }));

  // Simulate network delay
  await new Promise((r) => setTimeout(r, 150));

  return Response.json(results);
}
