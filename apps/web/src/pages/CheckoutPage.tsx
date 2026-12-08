import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { productsSimulated } from "@qi/config";
import { Button, Card, Page } from "../components/ui";
import { useAuth } from "../services/auth";
import { grantLocalOneShot, setPendingUnlockSession } from "../services/localEntitlements";

export function CheckoutPage() {
  const { sessionId = "" } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [paying, setPaying] = useState(false);
  const [done, setDone] = useState(false);

  const price = (productsSimulated.reportOneShot.priceCents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  if (!user) {
    setPendingUnlockSession(sessionId);
    return (
      <Navigate
        to={`/cadastro?next=${encodeURIComponent(`/quiz/${sessionId}/checkout`)}`}
        replace
      />
    );
  }

  async function paySimulated() {
    setPaying(true);
    await new Promise((r) => setTimeout(r, 900));
    grantLocalOneShot(user!.uid, sessionId);
    setPaying(false);
    setDone(true);
    window.setTimeout(() => nav(`/quiz/${sessionId}/relatorio`), 700);
  }

  return (
    <Page title="Desbloquear relatório">
      <Card style={{ maxWidth: 480, margin: "0 auto" }}>
        <p className="qi-serif" style={{ fontSize: "1.2rem" }}>
          Relatório individual desta sessão
        </p>
        <p>
          Inclui pontuação, gabarito, explicações e recomendações. Valor:{" "}
          <strong style={{ color: "var(--qi-coral)", fontSize: "1.35rem" }}>{price}</strong>
        </p>
        <p style={{ fontSize: "0.92rem" }}>
          Ambiente de demonstração: pagamento simulado. Nenhuma cobrança real.
        </p>

        {!done ? (
          <Button
            variant="coral"
            disabled={paying}
            onClick={() => void paySimulated()}
            style={{ width: "100%", minHeight: 52 }}
          >
            {paying ? "Processando…" : `Pagar ${price} e ver resultado`}
          </Button>
        ) : (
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
        )}

        <p style={{ marginTop: 16, marginBottom: 0 }}>
          <Link to={`/quiz/${sessionId}/conclusao`}>Voltar</Link>
        </p>
      </Card>
    </Page>
  );
}
