import { z } from "zod";

export const DifficultySchema = z.enum(["easy", "medium", "hard"]);
export type Difficulty = z.infer<typeof DifficultySchema>;

export const OptionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
});

export const QuestionPublicSchema = z.object({
  id: z.string(),
  version: z.number().int().positive(),
  categoryId: z.string(),
  subcategoryId: z.string().optional(),
  language: z.literal("pt-BR"),
  difficulty: DifficultySchema,
  question: z.string().min(8),
  options: z.array(OptionSchema).length(4),
  status: z.enum(["draft", "approved", "editorial-demo", "disabled"]),
});

export const QuestionPrivateSchema = QuestionPublicSchema.extend({
  correctOptionId: z.string(),
  explanation: z.string().min(8),
  sources: z.array(z.string()).default([]),
  verificationStatus: z.enum(["pending", "verified", "rejected", "needs_review"]),
  contentHash: z.string(),
});

export const SessionStatusSchema = z.enum([
  "CREATED",
  "CATEGORY_IN_PROGRESS",
  "BONUS_IN_PROGRESS",
  "COMPLETED",
  "ABANDONED",
  "EXPIRED",
]);

export const PaymentStatusSchema = z.enum([
  "PENDING",
  "PAID",
  "FAILED",
  "CANCELLED",
  "REFUNDED",
  "CHARGEBACK",
]);

export type SessionStatus = z.infer<typeof SessionStatusSchema>;
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;
export type QuestionPublic = z.infer<typeof QuestionPublicSchema>;
export type QuestionPrivate = z.infer<typeof QuestionPrivateSchema>;

export function validateQuestionQuality(q: z.infer<typeof QuestionPrivateSchema>): string[] {
  const errors: string[] = [];
  const texts = q.options.map((o) => o.text.trim().toLowerCase());
  if (new Set(texts).size !== 4) errors.push("duplicate_options");
  if (!q.options.some((o) => o.id === q.correctOptionId)) errors.push("invalid_correct_option");
  if (q.verificationStatus !== "verified" && q.status === "approved") {
    errors.push("unverified_cannot_publish");
  }
  return errors;
}
