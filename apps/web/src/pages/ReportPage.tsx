import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { canAccessReport, useAuth } from "../services/auth";
import { buildProtectedResult, getSession } from "../services/quizSession";
import { Card, Page } from "../components/ui";

type ReportPayload = Awaited<ReturnType<typeof buildProtectedResult>>;

export function ReportPage() {
  const { sessionId = "" } = useParams();
  const { entitlement, user } = useAuth();
  const session = getSession(sessionId);
  const ownerKey = user?.uid ?? session?.userId ?? null;
  const entitled = canAccessReport(entitlement, sessionId, ownerKey);
  const [payload, setPayload] = useState<ReportPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!entitled || !session || session.status !== "COMPLETED") {
      setPayload(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError("");
    void buildProtectedResult(session)
      .then((data) => {
        if (!cancelled) setPayload(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Falha no relatório");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [entitled, sessionId, session?.status, session?.source]);

  if (!entitled) {
    return <Navigate to={`/quiz/${sessionId}/conclusao`} replace />;
  }

  if (!session) {
    return (
      <Page title="Relatório">
        <p>Relatório indisponível para esta sessão neste dispositivo.</p>
        <Link to="/">Voltar</Link>
      </Page>
    );
  }

  if (loading) {
    return (
      <Page title="Relatório">
        <p>Calculando resultado…</p>
      </Page>
    );
  }

  if (error || !payload) {
    return (
      <Page title="Relatório">
        <p>{error || "Relatório indisponível para esta sessão neste dispositivo."}</p>
        <Link to="/">Voltar</Link>
      </Page>
    );
  }

  const { result, details } = payload;

  return (
    <Page title="Relatório individual">
      <Card>
        <p>
          Algoritmo {result.algorithmVersion}. Pontuação da sessão: <strong>{result.sessionScore}</strong>
        </p>
        <p>
          Taxa de acertos: {(result.accuracy * 100).toFixed(0)}% ({result.correctCount}/
          {result.validAnswers})
        </p>
        <p>
          Créditos na categoria:{" "}
          {result.progress.categoryCredits[session.categoryId] ?? 0} · progresso:{" "}
          {String(result.categoryPercents[session.categoryId] ?? "DADOS INSUFICIENTES")}
        </p>
        {session.source === "ai" ? (
          <p style={{ marginBottom: 0, opacity: 0.8 }}>Perguntas geradas por IA nesta sessão.</p>
        ) : null}
      </Card>
      <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
        {details.map((d: ReportPayload["details"][number]) => (
          <Card key={d.questionId}>
            <strong style={{ color: d.correct ? "var(--qi-success)" : "var(--qi-danger)" }}>
              {d.correct ? "Acerto" : "Erro"}
              {d.isBonus ? " · bônus" : ""}
            </strong>
            <p style={{ marginTop: 8, color: "var(--qi-ink)" }}>{d.question}</p>
            <p style={{ marginBottom: 0 }}>
              Sua resposta: {d.selectedOptionId.toUpperCase()} · Correta:{" "}
              {d.correctOptionId.toUpperCase()}
            </p>
            <p style={{ marginBottom: 0 }}>{d.explanation}</p>
          </Card>
        ))}
      </div>
      <p style={{ marginTop: 16 }}>
        <Link to="/categorias">Jogar outra categoria</Link>
      </p>
    </Page>
  );
}
