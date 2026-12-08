import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { categoriesSeed } from "@qi/config";
import { canAccessReport, useAuth } from "../services/auth";
import { buildProtectedResult, getSession } from "../services/quizSession";
import { Button, Page } from "../components/ui";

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
      <Page>
        <div className="qi-report-loading">
          <div className="qi-report-loading-orb" aria-hidden />
          <p className="qi-display" style={{ fontSize: "1.5rem", margin: 0 }}>
            Revelando seu atlas…
          </p>
          <p className="qi-serif" style={{ margin: "0.4rem 0 0", opacity: 0.85 }}>
            Pontuação e explicações a caminho.
          </p>
        </div>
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
  const accuracyPct = Math.round(result.accuracy * 100);
  const cat = categoriesSeed.find((c) => c.id === session.categoryId);
  const catName = cat?.name ?? session.categoryId;
  const ringStyle = {
    ["--qi-acc" as string]: `${accuracyPct}`,
  };

  return (
    <Page>
      <section className="qi-report-hero qi-rise">
        <div className="qi-report-hero-glow" aria-hidden />
        <span className="qi-pill qi-report-unlocked">Resultado desbloqueado</span>
        <h1 className="qi-display qi-report-title">Seu atlas de {catName}</h1>
        <p className="qi-serif qi-report-lead">
          Pagamento confirmado. Aqui está o desempenho completo desta sessão.
        </p>

        <div className="qi-report-score-row">
          <div className="qi-report-ring" style={ringStyle}>
            <div className="qi-report-ring-inner">
              <span className="qi-report-ring-value">{accuracyPct}%</span>
              <span className="qi-report-ring-label">acertos</span>
            </div>
          </div>
          <div className="qi-report-stats">
            <div className="qi-report-stat">
              <span className="qi-report-stat-label">Pontuação</span>
              <span className="qi-report-stat-value qi-report-stat-score">{result.sessionScore}</span>
            </div>
            <div className="qi-report-stat">
              <span className="qi-report-stat-label">Acertos</span>
              <span className="qi-report-stat-value">
                {result.correctCount}
                <small>/{result.validAnswers}</small>
              </span>
            </div>
            <div className="qi-report-stat">
              <span className="qi-report-stat-label">Créditos</span>
              <span className="qi-report-stat-value">
                {result.progress.categoryCredits[session.categoryId] ?? 0}
              </span>
            </div>
          </div>
        </div>

        {session.source === "ai" ? (
          <p className="qi-report-ai-note">Perguntas geradas por IA nesta sessão · {result.algorithmVersion}</p>
        ) : (
          <p className="qi-report-ai-note">Banco editorial · {result.algorithmVersion}</p>
        )}
      </section>

      <div className="qi-report-section-head qi-rise qi-rise-delay-1">
        <h2 className="qi-display" style={{ margin: 0, fontSize: "1.35rem" }}>
          Cada pergunta, revelada
        </h2>
        <p className="qi-serif" style={{ margin: "0.25rem 0 0" }}>
          Gabarito e explicação do que você marcou.
        </p>
      </div>

      <div className="qi-report-answers">
        {details.map((d: ReportPayload["details"][number], index: number) => (
          <article
            key={d.questionId}
            className={`qi-report-answer ${d.correct ? "is-correct" : "is-wrong"} qi-rise`}
            style={{ animationDelay: `${0.12 + index * 0.04}s` }}
          >
            <header className="qi-report-answer-head">
              <span className="qi-report-answer-badge">
                {d.correct ? "Acerto" : "Erro"}
                {d.isBonus ? " · bônus" : ""}
              </span>
              <span className="qi-report-answer-index">#{index + 1}</span>
            </header>
            <p className="qi-report-answer-q">{d.question}</p>
            <div className="qi-report-answer-opts">
              <span>
                Sua resposta: <strong>{d.selectedOptionId.toUpperCase()}</strong>
              </span>
              <span>
                Correta: <strong>{d.correctOptionId.toUpperCase()}</strong>
              </span>
            </div>
            <p className="qi-report-answer-explain">{d.explanation}</p>
          </article>
        ))}
      </div>

      <div className="qi-report-cta qi-rise qi-rise-delay-2">
        <Link to="/categorias">
          <Button variant="coral" style={{ minWidth: 220 }}>
            Jogar outra categoria
          </Button>
        </Link>
        <Link to="/" style={{ color: "var(--qi-ink)", opacity: 0.8 }}>
          Voltar ao início
        </Link>
      </div>
    </Page>
  );
}
