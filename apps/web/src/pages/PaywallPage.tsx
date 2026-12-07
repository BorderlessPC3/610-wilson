import { Link, useParams } from "react-router-dom";
import { productsSimulated } from "@qi/config";
import { Button, Card, Page } from "../components/ui";

export function PaywallPage() {
  const { sessionId = "" } = useParams();
  const price = (productsSimulated.reportOneShot.priceCents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  return (
    <Page title="Desbloquear relatório">
      <Card>
        <p>
          O relatório individual desta sessão inclui pontuação, acertos/erros, explicações,
          desempenho por dificuldade e recomendações de estudo.
        </p>
        <p>
          Valor simulado do relatório avulso: <strong>{price}</strong>. Não exibimos resultados
          pessoais inventados nem percentis sem base metodológica.
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link to={`/quiz/${sessionId}/checkout`}>
            <Button>Desbloquear por R$&nbsp;19,90</Button>
          </Link>
          <Link to="/planos">
            <Button variant="ghost">Ver Premium</Button>
          </Link>
        </div>
      </Card>
    </Page>
  );
}
