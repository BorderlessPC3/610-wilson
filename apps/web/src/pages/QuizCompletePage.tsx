import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { productsSimulated } from "@qi/config";
import { UnlockResultModal } from "../components/UnlockResultModal";
import { Button, Card, Page } from "../components/ui";
import { canAccessReport, useAuth } from "../services/auth";
import { getSession } from "../services/quizSession";

export function QuizCompletePage() {
  const { sessionId = "" } = useParams();
  const { entitlement, user } = useAuth();
  const session = getSession(sessionId);
  const ownerKey = user?.uid ?? session?.userId ?? "guest";
  const entitled = canAccessReport(entitlement, sessionId, ownerKey);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (session?.status === "COMPLETED" && !entitled) {
      const t = window.setTimeout(() => setModalOpen(true), 450);
      return () => window.clearTimeout(t);
    }
  }, [session?.status, entitled]);

  const price = (productsSimulated.reportOneShot.priceCents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  if (!session) {
    return (
      <Page title="Conclusão">
        <p>Sessão não encontrada neste dispositivo.</p>
      </Page>
    );
  }

  return (
    <Page title="Sessão concluída">
      <Card className={!entitled ? "qi-blur-result" : undefined}>
        <p>
          Você concluiu as 10 perguntas + 5 bônus. Participação registrada neste dispositivo.
        </p>
        {entitled ? (
          <Link to={`/quiz/${sessionId}/relatorio`}>
            <Button>Abrir relatório</Button>
          </Link>
        ) : (
          <p>O relatório detalhado fica protegido até o desbloqueio.</p>
        )}
      </Card>

      {!entitled ? (
        <div style={{ marginTop: 18, textAlign: "center" }}>
          <Button variant="coral" onClick={() => setModalOpen(true)}>
            Ver meu resultado · {price}
          </Button>
          <p style={{ marginTop: 10, fontSize: "0.9rem" }}>
            <Link to="/categorias">Jogar outra categoria</Link>
            {" · "}
            <Link to="/">Voltar ao início</Link>
          </p>
        </div>
      ) : null}

      <UnlockResultModal
        sessionId={sessionId}
        open={modalOpen && !entitled}
        onClose={() => setModalOpen(false)}
      />
    </Page>
  );
}
