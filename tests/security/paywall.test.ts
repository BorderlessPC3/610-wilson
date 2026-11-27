import { describe, expect, it } from "vitest";
import { assertProductionSafe } from "@qi/config";
import { validateQuestionQuality } from "@qi/contracts";
import { signMockEvent, verifyMockSignature } from "../../functions/src/payments/mockProvider";

describe("security contracts", () => {
  it("T20: duplicate options rejected", () => {
    const errors = validateQuestionQuality({
      id: "x",
      version: 1,
      categoryId: "history",
      language: "pt-BR",
      difficulty: "easy",
      question: "Pergunta de teste longa o suficiente?",
      options: [
        { id: "a", text: "igual" },
        { id: "b", text: "igual" },
        { id: "c", text: "c" },
        { id: "d", text: "d" },
      ],
      correctOptionId: "a",
      explanation: "Explicação longa o suficiente",
      sources: [],
      verificationStatus: "pending",
      contentHash: "abc",
      status: "draft",
    });
    expect(errors).toContain("duplicate_options");
  });

  it("T21: unverified cannot publish as approved", () => {
    const errors = validateQuestionQuality({
      id: "x",
      version: 1,
      categoryId: "history",
      language: "pt-BR",
      difficulty: "easy",
      question: "Pergunta de teste longa o suficiente?",
      options: [
        { id: "a", text: "a1" },
        { id: "b", text: "b1" },
        { id: "c", text: "c1" },
        { id: "d", text: "d1" },
      ],
      correctOptionId: "a",
      explanation: "Explicação longa o suficiente",
      sources: [],
      verificationStatus: "pending",
      contentHash: "abc",
      status: "approved",
    });
    expect(errors).toContain("unverified_cannot_publish");
  });

  it("T24: mock blocked in production config guard", () => {
    expect(() =>
      assertProductionSafe("PRODUCTION", { paymentProvider: "mock", questionProvider: "openai" }),
    ).toThrow(/MockPaymentProvider/);
  });

  it("T15: invalid webhook signature rejected", () => {
    const event = signMockEvent({
      id: "evt1",
      type: "payment.approved",
      userId: "u1",
      productId: "report_oneshot",
      amountCents: 1990,
      currency: "BRL",
    });
    event.signature = "tampered";
    expect(verifyMockSignature(event)).toBe(false);
  });
});
