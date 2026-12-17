import { Link, useParams } from "react-router-dom";
import { reportUnlockPricing } from "@qi/config";
import { Button, Card, Page } from "../components/ui";
import { formatUnlockAmountBRL } from "../services/reportPricing";

export function PaywallPage() {
  const { sessionId = "" } = useParams();
  const price = formatUnlockAmountBRL(reportUnlockPricing.fixedReais);

  return (
    <Page title="Desbloquear relatório">
      <Card>
        <p>
          O relatório individual desta sessão inclui pontuação, acertos/erros, explicações,
          desempenho por dificuldade e recomendações de estudo.
        </p>
        <p>
          Valor do primeiro quiz: <strong>{price}</strong> via Pix.
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link to={`/quiz/${sessionId}/checkout`}>
            <Button>Pagar {price} e desbloquear</Button>
          </Link>
        </div>
      </Card>
    </Page>
  );
}
