import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button, Card, Page } from "../components/ui";

export function CheckoutPage() {
  const { sessionId = "" } = useParams();
  const [status, setStatus] = useState<"idle" | "pending" | "failed" | "info">("idle");

  return (
    <Page title="Checkout simulado">
      <Card>
        <p>
          Provedor de pagamento: <strong>mock</strong>. Nenhuma cobrança real é realizada. Em
          ambientes sem Cloud Functions, o checkout simulado não concede entitlement automaticamente.
          Use a conta Premium de demonstração para ver relatórios.
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button
            onClick={() => {
              setStatus("pending");
            }}
          >
            Simular pendente
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              setStatus("failed");
            }}
          >
            Simular recusa
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setStatus("info");
            }}
          >
            Simular aprovado (sem liberação local)
          </Button>
        </div>
        {status === "pending" ? <p>Pagamento pendente (simulado).</p> : null}
        {status === "failed" ? <p style={{ color: "var(--qi-danger)" }}>Pagamento recusado (simulado).</p> : null}
        {status === "info" ? (
          <p>
            Evento de sucesso no navegador não libera relatório. A liberação exige webhook/Functions
            ou conta demo Premium.
          </p>
        ) : null}
        <p style={{ marginTop: 16 }}>
          <Link to={`/app/quiz/${sessionId}/conclusao`}>Voltar à conclusão</Link>
        </p>
      </Card>
    </Page>
  );
}
