import { Link } from "react-router-dom";
import { Button, Card, Page } from "../components/ui";

export function OnboardingPage() {
  return (
    <Page title="Bem-vindo ao atlas">
      <Card>
        <ol>
          <li>Escolha uma categoria</li>
          <li>Complete o quiz e o bônus</li>
          <li>Desbloqueie o relatório quando quiser detalhes</li>
        </ol>
        <p>Relatórios detalhados são pagos. Participe primeiro; decida depois.</p>
        <Link to="/app">
          <Button>Ir ao dashboard</Button>
        </Link>
      </Card>
    </Page>
  );
}
