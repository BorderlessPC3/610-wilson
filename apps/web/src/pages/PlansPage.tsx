import { productsSimulated } from "@qi/config";
import { Card, Page } from "../components/ui";

function formatBRL(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function PlansPage() {
  return (
    <Page title="Planos">
      <p>Valores exibidos são simulados para desenvolvimento e demonstração.</p>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))" }}>
        <Card>
          <h2>Free</h2>
          <p>Quizzes, bônus, conclusão e histórico básico de participação.</p>
          <strong>R$ 0</strong>
        </Card>
        <Card>
          <h2>{productsSimulated.reportOneShot.name}</h2>
          <p>Desbloqueia o relatório de uma sessão específica.</p>
          <strong>{formatBRL(productsSimulated.reportOneShot.priceCents)} (simulado)</strong>
        </Card>
        <Card>
          <h2>Premium</h2>
          <p>
            Mensal {formatBRL(productsSimulated.premiumMonthly.priceCents)} ou anual{" "}
            {formatBRL(productsSimulated.premiumYearly.priceCents)} (simulados).
          </p>
        </Card>
      </div>
    </Page>
  );
}
