import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { Button, Card, Page } from "../components/ui";
import { useAuth } from "../services/auth";
import {
  setPendingUnlockAmountReais,
  setPendingUnlockSession,
} from "../services/localEntitlements";
import { checkUnlockPix, createUnlockPix } from "../services/payments";
import { formatUnlockAmountBRL, unlockAmountReais } from "../services/reportPricing";

export function CheckoutPage() {
  const { sessionId = "" } = useParams();
  const { user, refreshEntitlement } = useAuth();
  const nav = useNavigate();
  const price = unlockAmountReais();
  const priceLabel = formatUnlockAmountBRL(price);

  const [paying, setPaying] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [cpf, setCpf] = useState("");
  const [orderId, setOrderId] = useState<string | null>(null);
  const [pixImage, setPixImage] = useState<string | null>(null);
  const [pixPayload, setPixPayload] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!orderId || done) return;
    let cancelled = false;
    const tick = async () => {
      try {
        const st = await checkUnlockPix(orderId);
        if (cancelled) return;
        if (st.paid) {
          setDone(true);
          await refreshEntitlement();
          window.setTimeout(() => nav(`/quiz/${sessionId}/relatorio`), 800);
        }
      } catch {
        /* poll silencioso */
      }
    };
    const id = window.setInterval(() => void tick(), 3500);
    void tick();
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [orderId, done, nav, sessionId, refreshEntitlement]);

  if (!user) {
    setPendingUnlockAmountReais(price);
    setPendingUnlockSession(sessionId, price);
    return (
      <Navigate
        to={`/cadastro?next=${encodeURIComponent(`/quiz/${sessionId}/checkout`)}`}
        replace
      />
    );
  }

  async function startPix() {
    setError("");
    setPaying(true);
    try {
      setPendingUnlockAmountReais(price);
      const result = await createUnlockPix({
        sessionId,
        amountReais: price,
        cpf,
      });
      setOrderId(result.orderId);
      setPixImage(result.pixQrCodeImage ?? null);
      setPixPayload(result.pixPayload ?? null);
    } catch (err) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: string }).message)
          : "Falha ao criar cobrança Pix";
      setError(msg.replace(/^Firebase:\s*/i, "").replace(/\s*\(.*\)$/, ""));
    } finally {
      setPaying(false);
    }
  }

  async function copyPix() {
    if (!pixPayload) return;
    try {
      await navigator.clipboard.writeText(pixPayload);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Não foi possível copiar. Selecione o código manualmente.");
    }
  }

  return (
    <Page title="Desbloquear relatório">
      <Card style={{ maxWidth: 480, margin: "0 auto" }}>
        <p className="qi-serif" style={{ fontSize: "1.2rem" }}>
          Relatório do primeiro quiz
        </p>
        <p>
          Pagamento Pix (Asaas). Valor fixo:{" "}
          <strong style={{ color: "var(--qi-coral)", fontSize: "1.25rem" }}>{priceLabel}</strong>
        </p>

        {!orderId && !done ? (
          <>
            <label className="qi-amount-field" htmlFor="qi-checkout-cpf">
              <span>CPF (obrigatório para Pix)</span>
              <input
                id="qi-checkout-cpf"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="000.000.000-00"
                value={cpf}
                disabled={paying}
                onChange={(e) => setCpf(e.target.value)}
              />
            </label>

            {error ? <p style={{ color: "var(--qi-danger)" }}>{error}</p> : null}

            <Button
              variant="coral"
              disabled={paying || cpf.replace(/\D/g, "").length < 11}
              onClick={() => void startPix()}
              style={{ width: "100%", minHeight: 52 }}
            >
              {paying ? "Gerando Pix…" : `Pagar ${priceLabel} com Pix`}
            </Button>
          </>
        ) : null}

        {orderId && !done ? (
          <div style={{ display: "grid", gap: 12, justifyItems: "center", textAlign: "center" }}>
            <p style={{ margin: 0 }}>
              Escaneie o QR Code ou copie o código Pix. Liberamos o relatório assim que o
              pagamento confirmar.
            </p>
            {pixImage ? (
              <img
                src={`data:image/png;base64,${pixImage}`}
                alt="QR Code Pix"
                width={220}
                height={220}
                style={{ borderRadius: 12, background: "#fff", padding: 8 }}
              />
            ) : null}
            {pixPayload ? (
              <>
                <textarea
                  readOnly
                  value={pixPayload}
                  rows={4}
                  style={{
                    width: "100%",
                    fontSize: "0.75rem",
                    resize: "none",
                    borderRadius: 12,
                    padding: 10,
                  }}
                />
                <Button type="button" onClick={() => void copyPix()} style={{ width: "100%" }}>
                  {copied ? "Copiado" : "Copiar código Pix"}
                </Button>
              </>
            ) : null}
            <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--qi-muted)" }}>
              Aguardando pagamento… ({priceLabel})
            </p>
            {error ? <p style={{ color: "var(--qi-danger)" }}>{error}</p> : null}
          </div>
        ) : null}

        {done ? (
          <div className="qi-checkout-success">
            <div className="qi-checkout-success-icon" aria-hidden>
              ✓
            </div>
            <p
              className="qi-display"
              style={{ margin: "0 0 0.35rem", fontSize: "1.35rem", color: "var(--qi-accent)" }}
            >
              Pagamento aprovado
            </p>
            <p className="qi-serif" style={{ margin: 0, fontSize: "1.1rem" }}>
              Abrindo seu atlas completo…
            </p>
          </div>
        ) : null}

        <p style={{ marginTop: 16, marginBottom: 0 }}>
          <Link to={`/quiz/${sessionId}/conclusao`}>Voltar</Link>
        </p>
      </Card>
    </Page>
  );
}
