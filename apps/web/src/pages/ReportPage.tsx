import { useMemo } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { canAccessReport, useAuth } from "../services/auth";
import { buildProtectedResult, getSession } from "../services/quizSession";
import { Card, Page } from "../components/ui";

export function ReportPage() {
  const { sessionId = "" } = useParams();
  const { entitlement } = useAuth();
  const entitled = canAccessReport(entitlement, sessionId);
  const session = getSession(sessionId);

  const payload = useMemo(() => {
    if (!entitled || !session || session.status !== "COMPLETED") return null;
    return buildProtectedResult(session);
  }, [entitled, session]);

  if (!entitled) {
    return <Navigate to={`/app/quiz/${sessionId}/paywall`} replace />;
  }

  if (!session || !payload) {
    return (
      <Page title="Relatório">
        <p>Relatório indisponível para esta sessão neste dispositivo.</p>
        <Link to="/app">Voltar</Link>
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
          Índice geral observado:{" "}
          {typeof result.generalPercent === "number"
            ? `${result.generalPercent.toFixed(0)}%`
            : result.generalPercent}
        </p>
      </Card>
      <Card style={{ marginTop: 12 }}>
        <h2 style={{ fontSize: "1.2rem" }}>Detalhes</h2>
        <ul style={{ paddingLeft: 18 }}>
          {details.map((d) => (
            <li key={d.questionId} style={{ marginBottom: 12 }}>
              <strong>{d.correct ? "Acerto" : "Erro"}</strong> · {d.question}
              <div style={{ opacity: 0.9, marginTop: 4 }}>{d.explanation}</div>
            </li>
          ))}
        </ul>
      </Card>
    </Page>
  );
}
