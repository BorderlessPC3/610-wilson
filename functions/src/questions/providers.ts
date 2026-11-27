import { aiBudgetSafe } from "./aiGuard";

export interface QuestionProvider {
  generateBatch(input: { categoryId: string; count: number }): Promise<object[]>;
}

export class MockQuestionProvider implements QuestionProvider {
  async generateBatch(input: { categoryId: string; count: number }) {
    if (process.env.APP_ENV === "PRODUCTION") {
      throw new Error("MockQuestionProvider blocked in PRODUCTION");
    }
    aiBudgetSafe();
    const count = Math.min(input.count, 20);
    return Array.from({ length: count }, (_, i) => ({
      categoryId: input.categoryId,
      language: "pt-BR",
      difficulty: "medium",
      question: `Pergunta mock ${i + 1} de ${input.categoryId}?`,
      options: [
        { id: "a", text: "A" },
        { id: "b", text: "B" },
        { id: "c", text: "C" },
        { id: "d", text: "D" },
      ],
      correctOptionId: "a",
      explanation: "Explicação mock para validação de schema.",
      sources: [],
      verificationStatus: "pending",
      status: "draft",
    }));
  }
}

export class OpenAIQuestionProvider implements QuestionProvider {
  async generateBatch(): Promise<object[]> {
    if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY missing");
    throw new Error("OpenAI provider not configured in this environment");
  }
}

export function getQuestionProvider(): QuestionProvider {
  const name = process.env.QUESTION_PROVIDER ?? "mock";
  if (name === "openai") return new OpenAIQuestionProvider();
  return new MockQuestionProvider();
}
