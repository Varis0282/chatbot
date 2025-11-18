import { connectMongoose } from "@/lib/mongoose";
import { SessionModel } from "@/models/Session";
import { NextRequest } from "next/server";

export const runtime = "nodejs";

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  try {
    await connectMongoose();
    const doc = await SessionModel.findOne({ id: params.id }, { _id: 0, __v: 0 }).lean();
    if (!doc) return new Response("Not found", { status: 404 });
    return Response.json(doc);
  } catch (e: any) {
    return new Response(e?.message || "DB error", { status: 500 });
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  try {
    await connectMongoose();
    await SessionModel.deleteOne({ id: params.id });
    return new Response(null, { status: 204 });
  } catch (e: any) {
    return new Response(e?.message || "DB error", { status: 500 });
  }
}


