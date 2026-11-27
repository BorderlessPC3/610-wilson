import { describe, expect, it } from "vitest";
import { assertProductionSafe } from "@qi/config";
import { canTransition } from "@qi/domain";

describe("holdout red team", () => {
  it("production with mock question provider blocked", () => {
    expect(() =>
      assertProductionSafe("PRODUCTION", { paymentProvider: "stripe", questionProvider: "mock" }),
    ).toThrow(/MockQuestionProvider/);
  });

  it("completed session cannot regress", () => {
    expect(canTransition("COMPLETED", "CATEGORY_IN_PROGRESS")).toBe(false);
  });
});
