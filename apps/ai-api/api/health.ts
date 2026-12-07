import type { VercelRequest, VercelResponse } from "@vercel/node";

export default function handler(_req: VercelRequest, res: VercelResponse) {
  res.status(200).json({
    ok: true,
    service: "quiz-intelligence-ai-api",
    openaiConfigured: Boolean(process.env.OPENAI_API_KEY),
    adminConfigured: Boolean(process.env.AI_ADMIN_TOKEN),
  });
}
