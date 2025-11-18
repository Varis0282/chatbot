import mongoose, { Schema, type InferSchemaType, models } from "mongoose";

const ArtifactSchema = new Schema(
  {
    id: { type: String, required: true },
    kind: { type: String, enum: ["code", "markdown"], required: true },
    title: { type: String },
    content: { type: String, required: true },
  },
  { _id: false }
);

const MessageSchema = new Schema(
  {
    id: { type: String, required: true },
    role: { type: String, enum: ["user", "assistant", "system"], required: true },
    content: { type: String, required: true },
    createdAt: { type: Number, required: true },
    artifacts: { type: [ArtifactSchema], default: [] },
  },
  { _id: false }
);

const SessionSchema = new Schema(
  {
    id: { type: String, required: true, index: true, unique: true },
    title: { type: String, required: true },
    createdAt: { type: Number, required: true },
    updatedAt: { type: Number, required: true },
    messages: { type: [MessageSchema], default: [] },
  },
  { timestamps: false }
);

export type SessionDoc = InferSchemaType<typeof SessionSchema>;

export const SessionModel = models.Session || mongoose.model("Session", SessionSchema);


