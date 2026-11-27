import { Link, useParams } from "react-router-dom";
import { canAccessReport, useAuth } from "../services/auth";
import { getSession } from "../services/quizSession";
import { Button, Card, Page } from "../components/ui";

export function QuizCompletePage() {
  const { sessionId = "" } = useParams();
  const { entitlement } = useAuth();
  const session = getSession(sessionId);
  const entitled = canAccessReport(entitlement, sessionId);

  if (!session) {
    return (
      <Page title="Conclusão">
        <p>Sessão não encontrada.</p>
      </Page>
    );
  }

  return (
    <Page title="Sessão concluída">
      <Card>
        <p>
          Você concluiu a categoria principal e o desafio bônus. A confirmação de participação foi
          registrada neste dispositivo.
        </p>
        {!entitled ? (
          <>
            <p>
              O relatório detalhado (pontuação, gabarito, explicações e recomendações) permanece
              protegido até a liberação por pagamento ou Premium.
            </p>
            <Link to={`/app/quiz/${sessionId}/paywall`}>
              <Button>Ver opções de desbloqueio</Button>
            </Link>
          </>
        ) : (
          <Link to={`/app/relatorio/${sessionId}`}>
            <Button>Abrir relatório</Button>
          </Link>
        )}
      </Card>
    </Page>
  );
}
