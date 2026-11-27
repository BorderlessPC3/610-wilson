export type MockPaymentEvent = {
  id: string;
  type: "payment.approved" | "payment.failed" | "payment.pending" | "payment.refunded" | "subscription.expired";
  userId: string;
  sessionId?: string;
  productId: string;
  amountCents: number;
  currency: string;
  signature: string;
};

const SECRET = process.env.PAYMENT_WEBHOOK_SECRET ?? "dev-mock-secret";

export function signMockEvent(payload: Omit<MockPaymentEvent, "signature">): MockPaymentEvent {
  const signature = `mock:${SECRET}:${payload.id}:${payload.type}`;
  return { ...payload, signature };
}

export function verifyMockSignature(event: MockPaymentEvent): boolean {
  if (process.env.APP_ENV === "PRODUCTION" && process.env.PAYMENT_PROVIDER === "mock") {
    throw new Error("MockPaymentProvider blocked in PRODUCTION");
  }
  return event.signature === `mock:${SECRET}:${event.id}:${event.type}`;
}
