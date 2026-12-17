import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { reportUnlockPricing } from "@qi/config";
import { UnlockResultModal } from "../components/UnlockResultModal";
import { Button, Card, Page } from "../components/ui";
import { canAccessReport, useAuth } from "../services/auth";
import {
  buildProtectedResult,
  feedbackForCorrectCount,
  getSession,
} from "../services/quizSession";
import { formatUnlockAmountBRL } from "../services/reportPricing";

export function QuizCompletePage() {
  const { sessionId = "" } = useParams();
  const { entitlement, user, loading: authLoading } = useAuth();
  const session = getSession(sessionId);
  const ownerKey = user?.uid ?? session?.userId ?? "guest";
  const entitled = canAccessReport(entitlement, sessionId, ownerKey);
  const [modalOpen, setModalOpen] = useState(false);
  const [correctCount, setCorrectCount] = useState<number | null>(null);

  useEffect(() => {
    if (session?.status === "COMPLETED" && !entitled && !authLoading) {
      const t = window.setTimeout(() => setModalOpen(true), 450);
      return () => window.clearTimeout(t);
    }
  }, [session?.status, entitled, authLoading]);

  useEffect(() => {
    if (!session || session.status !== "COMPLETED") return;
    let cancelled = false;
    void buildProtectedResult(session)
      .then((data) => {
        if (!cancelled) setCorrectCount(data.result.correctCount);
      })
      .catch(() => {
        if (!cancelled) setCorrectCount(null);
      });
    return () => {
      cancelled = true;
    };
  }, [sessionId, session?.status]);

  const feedback = correctCount == null ? null : feedbackForCorrectCount(correctCount);

  const priceHint = formatUnlockAmountBRL(reportUnlockPricing.fixedReais);

  if (session?.vipBet && entitled) {
    return <Navigate to={`/quiz/${sessionId}/relatorio`} replace />;
  }

  if (!session) {
    return (
      <Page title="Conclusão">
        <p>Sessão não encontrada neste dispositivo.</p>
      </Page>
    );
  }

  return (
    <Page title="Sessão concluída">
      {feedback ? (
        <section className="qi-feedback-banner">
          <span className="qi-feedback-label">{feedback.label}</span>
          <h2 className="qi-display" style={{ margin: "0 0 0.35rem", fontSize: "1.8rem" }}>
            {correctCount} acertos
          </h2>
          <p className="qi-serif" style={{ margin: 0, fontSize: "1.15rem" }}>
            {feedback.message}
          </p>
          <p style={{ margin: "0.75rem 0 0", fontSize: "0.9rem", opacity: 0.8 }}>
            Escala: 8 Bom · 9 Muito bom · 10 Excelente · 11 a 12 Excepcional
          </p>
        </section>
      ) : (
        <p>Calculando seu feedback…</p>
      )}
      <Card className={!entitled ? "qi-blur-result" : undefined}>
        <p>Você concluiu as 12 perguntas. Sem bloco de perguntas gerais no final.</p>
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
            Ver meu resultado · {priceHint}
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
