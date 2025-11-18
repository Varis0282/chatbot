import { NextRequest } from "next/server";
import { connectMongoose } from "@/lib/mongoose";
import { SessionModel } from "@/models/Session";

export const runtime = "nodejs";

export async function GET() {
  try {
    await connectMongoose();
    const sessions = await SessionModel.find({}, { _id: 0, __v: 0 }).sort({ updatedAt: -1 }).lean();
    return Response.json(sessions);
  } catch (e: any) {
    return new Response(e?.message || "DB error", { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectMongoose();
    const body = await req.json();
    if (!body || !body.id) return new Response("Invalid session", { status: 400 });
    await SessionModel.updateOne({ id: body.id }, { $set: body }, { upsert: true });
    return new Response(null, { status: 204 });
  } catch (e: any) {
    return new Response(e?.message || "DB error", { status: 500 });
  }
}


