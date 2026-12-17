/** Cliente Asaas (produção/sandbox) para PIX do relatório. */

export type AsaasCustomer = { id: string; name?: string; email?: string };
export type AsaasPayment = {
  id: string;
  status?: string;
  invoiceUrl?: string;
  value?: number;
  externalReference?: string;
};
export type AsaasPixQrCode = {
  encodedImage?: string;
  payload?: string;
  expirationDate?: string;
};

function normalizeSecret(value: string | undefined): string {
  let trimmed = (value ?? "")
    .replace(/^\uFEFF/, "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim();
  if (
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function getAsaasApiKey(): string {
  const key = normalizeSecret(process.env.ASAAS_API_KEY);
  if (!key) throw new Error("asaas_not_configured");
  return key;
}

export function isAsaasConfigured(): boolean {
  try {
    return Boolean(getAsaasApiKey());
  } catch {
    return false;
  }
}

export function getAsaasWebhookToken(): string {
  return (
    normalizeSecret(process.env.ASAAS_WEBHOOK_TOKEN) ||
    normalizeSecret(process.env.ASAAS_WEBHOOK_SECRET)
  );
}

/** Base sem /v3 no fim (evita /v3/v3). */
function getAsaasBaseUrl(): string {
  const raw =
    process.env.ASAAS_API_URL?.trim() ||
    process.env.ASAAS_BASE_URL?.trim() ||
    "https://api.asaas.com";
  return raw.replace(/\/$/, "").replace(/\/v3$/i, "");
}

async function asaasRequest<T>(
  path: string,
  init?: { method?: string; body?: unknown },
): Promise<T> {
  const apiKey = getAsaasApiKey();
  const url = `${getAsaasBaseUrl()}/v3${path}`;
  const res = await fetch(url, {
    method: init?.method ?? (init?.body ? "POST" : "GET"),
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "User-Agent": "PureQuiz/610-Wilson",
      access_token: apiKey,
    },
    ...(init?.body ? { body: JSON.stringify(init.body) } : {}),
  });

  const text = await res.text();
  let json: unknown = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(text.slice(0, 300) || `Asaas HTTP ${res.status}`);
  }

  if (!res.ok) {
    const body = json as { errors?: Array<{ description?: string }>; message?: string };
    const first = body.errors?.[0]?.description || body.message || `Asaas HTTP ${res.status}`;
    throw new Error(first);
  }
  return json as T;
}

function dueDatePlusDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export async function createAsaasCustomer(params: {
  name: string;
  email: string;
  cpfCnpj: string;
  mobilePhone?: string;
}): Promise<AsaasCustomer> {
  const cpfCnpj = params.cpfCnpj.replace(/\D/g, "").slice(0, 14);
  const body: Record<string, string> = {
    name: params.name.trim() || "Cliente PureQuiz",
    email: params.email.trim(),
    cpfCnpj,
  };
  const phone = params.mobilePhone?.replace(/\D/g, "").slice(0, 11);
  if (phone) body.mobilePhone = phone;
  return asaasRequest<AsaasCustomer>("/customers", { method: "POST", body });
}

export async function createPixPayment(params: {
  customerId: string;
  valueReais: number;
  externalReference: string;
  description?: string;
}): Promise<AsaasPayment> {
  const body: Record<string, string | number> = {
    customer: params.customerId,
    billingType: "PIX",
    value: Math.round(params.valueReais * 100) / 100,
    dueDate: dueDatePlusDays(1),
    externalReference: params.externalReference,
  };
  if (params.description?.trim()) {
    body.description = params.description.trim().slice(0, 500);
  }
  return asaasRequest<AsaasPayment>("/payments", { method: "POST", body });
}

export async function getPixQrCode(paymentId: string): Promise<AsaasPixQrCode> {
  return asaasRequest<AsaasPixQrCode>(
    `/payments/${encodeURIComponent(paymentId)}/pixQrCode`,
  );
}

export async function getAsaasPayment(paymentId: string): Promise<AsaasPayment> {
  return asaasRequest<AsaasPayment>(`/payments/${encodeURIComponent(paymentId)}`, {
    method: "GET",
  });
}

export function isPaidStatus(status: string | undefined): boolean {
  const s = (status ?? "").toUpperCase();
  return s === "RECEIVED" || s === "CONFIRMED" || s === "RECEIVED_IN_CASH";
}

export type AsaasTransfer = {
  id: string;
  status?: string;
  value?: number;
  failReason?: string;
};

export type PixKeyType = "CPF" | "CNPJ" | "EMAIL" | "PHONE" | "EVP";

/** Transferência Pix de saída (saque do saldo VIP). Exige conta Asaas aprovada. */
export async function createPixTransfer(params: {
  valueReais: number;
  pixKey: string;
  pixKeyType: PixKeyType;
  externalReference: string;
  description?: string;
}): Promise<AsaasTransfer> {
  return asaasRequest<AsaasTransfer>("/transfers", {
    method: "POST",
    body: {
      value: Math.round(params.valueReais * 100) / 100,
      operationType: "PIX",
      pixAddressKey: params.pixKey,
      pixAddressKeyType: params.pixKeyType,
      externalReference: params.externalReference,
      description: (params.description ?? "Saque PureQuiz").slice(0, 140),
    },
  });
}
