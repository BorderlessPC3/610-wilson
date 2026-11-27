import { describe, expect, it } from "vitest";
import { applyAnswer, emptyProgress, percentFromCredits, scoreSession } from "@qi/domain";
import { transition } from "@qi/domain";

describe("score.v1", () => {
  it("T03: history answers update only history", () => {
    let p = emptyProgress();
    const r = applyAnswer(
      p,
      {
        questionId: "q1",
        categoryId: "history",
        difficulty: "easy",
        selectedOptionId: "a",
        correctOptionId: "a",
        isBonus: false,
      },
      "history",
    );
    expect(r.progress.categoryCredits.history).toBe(1);
    expect(r.progress.categoryCredits.science).toBeUndefined();
    expect(r.progress.generalCredits).toBe(0);
  });

  it("T04: bonus updates only general knowledge", () => {
    const r = applyAnswer(
      emptyProgress(),
      {
        questionId: "b1",
        categoryId: "science",
        difficulty: "medium",
        selectedOptionId: "a",
        correctOptionId: "a",
        isBonus: true,
      },
      "history",
    );
    expect(r.progress.generalCredits).toBe(2);
    expect(r.progress.categoryCredits.science).toBeUndefined();
  });

  it("T05: progress stays 0-100", () => {
    expect(percentFromCredits(0)).toBe(0);
    expect(percentFromCredits(50)).toBe(50);
    expect(percentFromCredits(200)).toBe(100);
  });

  it("T06/T07: duplicate answer does not double credit; completed scoring idempotent credits", () => {
    let p = emptyProgress();
    const a = {
      questionId: "q1",
      categoryId: "history",
      difficulty: "hard" as const,
      selectedOptionId: "a",
      correctOptionId: "a",
      isBonus: false,
    };
    p = applyAnswer(p, a, "history").progress;
    p = applyAnswer(p, a, "history").progress;
    expect(p.categoryCredits.history).toBe(3);
  });

  it("T31: repeated question id does not add credits", () => {
    const answers = [
      {
        questionId: "q1",
        categoryId: "history",
        difficulty: "easy" as const,
        selectedOptionId: "a",
        correctOptionId: "a",
        isBonus: false,
      },
      {
        questionId: "q1",
        categoryId: "history",
        difficulty: "easy" as const,
        selectedOptionId: "a",
        correctOptionId: "a",
        isBonus: false,
      },
    ];
    const result = scoreSession(answers, "history");
    expect(result.progress.categoryCredits.history).toBe(1);
    expect(result.sessionScore).toBe(20);
  });

  it("T33: annulled question does not hurt score", () => {
    const result = scoreSession(
      [
        {
          questionId: "q1",
          categoryId: "history",
          difficulty: "hard",
          selectedOptionId: "b",
          correctOptionId: "a",
          isBonus: false,
          annulled: true,
        },
      ],
      "history",
    );
    expect(result.sessionScore).toBe(0);
    expect(result.validAnswers).toBe(0);
  });

  it("rejects invalid session transition", () => {
    expect(() => transition("COMPLETED", "CATEGORY_IN_PROGRESS")).toThrow();
  });
});
