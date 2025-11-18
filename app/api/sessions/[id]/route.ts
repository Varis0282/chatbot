import { connectMongoose } from "@/lib/mongoose";
import { SessionModel } from "@/models/Session";
import { NextRequest } from "next/server";

export const runtime = "nodejs";

type Context = {
  params: Promise<{ id: string }>;
};

async function resolveId(context: Context) {
  return (await context.params).id;
}

export async function GET(_: NextRequest, context: Context) {
  try {
    const id = await resolveId(context);
    await connectMongoose();
    const doc = await SessionModel.findOne({ id }, { _id: 0, __v: 0 }).lean();
    if (!doc) return new Response("Not found", { status: 404 });
    return Response.json(doc);
  } catch (e: any) {
    return new Response(e?.message || "DB error", { status: 500 });
  }
}

export async function DELETE(_: NextRequest, context: Context) {
  try {
    const id = await resolveId(context);
    await connectMongoose();
    await SessionModel.deleteOne({ id });
    return new Response(null, { status: 204 });
  } catch (e: any) {
    return new Response(e?.message || "DB error", { status: 500 });
  }
}


