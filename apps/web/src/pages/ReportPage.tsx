import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { categoriesSeed } from "@qi/config";
import { VipInviteModal } from "../components/VipInviteModal";
import { noteQuizScore } from "../services/attemptGate";
import { canAccessReport, useAuth } from "../services/auth";
import { acceptVip, settleVipBet } from "../services/payments";
import { buildProtectedResult, getSession, markVipBetSettled } from "../services/quizSession";
import { useVipAccess, writeVipAccepted } from "../services/vipAccess";
import { Button, Page } from "../components/ui";

type ReportPayload = Awaited<ReturnType<typeof buildProtectedResult>>;

export function ReportPage() {
  const { sessionId = "" } = useParams();
  const { entitlement, user, refreshEntitlement, loading: authLoading } = useAuth();
  const nav = useNavigate();
  const session = getSession(sessionId);
  const ownerKey = user?.uid ?? session?.userId ?? null;
  const entitled = canAccessReport(entitlement, sessionId, ownerKey);
  const [payload, setPayload] = useState<ReportPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const grantStarted = useRef(false);
  const [prize, setPrize] = useState<string>("");
  const vip = useVipAccess();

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

  useEffect(() => {
    if (!payload || !session) return;
    noteQuizScore(session.id, payload.result.correctCount);
  }, [payload, session]);

  useEffect(() => {
    if (!payload || !session || !user) return;
    if (!session.vipBet || session.vipBet.settled || !session.answerSeal) return;
    let cancelled = false;
    void settleVipBet({
      orderId: session.vipBet.orderId,
      answerSeal: session.answerSeal,
      answers: session.answers.map((a) => ({
        questionId: a.questionId,
        selectedOptionId: a.selectedOptionId,
      })),
    })
      .then((res) => {
        if (cancelled) return;
        markVipBetSettled(session.id);
        const label =
          res.multiplier > 0
            ? `Aposta liquidada: ${res.correct} acertos, ${res.multiplier}x, prêmio R$ ${res.prizeReais.toFixed(2).replace(".", ",")}. Saldo VIP R$ ${res.balanceReais.toFixed(2).replace(".", ",")}.`
            : `Aposta encerrada com ${res.correct} acertos. Abaixo de 8 o valor não volta.`;
        setPrize(label);
      })
      .catch((err) => {
        if (!cancelled) setPrize(err instanceof Error ? err.message : "Falha ao liquidar a aposta");
      });
    return () => {
      cancelled = true;
    };
  }, [payload, session, user]);

  // 8 ou mais acertos libera o VIP direto. O parabéns aparece só na primeira liberação.
  useEffect(() => {
    if (!payload || !session || !user || session.vipBet || !session.answerSeal) return;
    if (payload.result.correctCount < 8) return;
    if (!vip.ready || vip.accepted || grantStarted.current) return;
    grantStarted.current = true;
    void acceptVip({
      answerSeal: session.answerSeal,
      answers: session.answers.map((a) => ({
        questionId: a.questionId,
        selectedOptionId: a.selectedOptionId,
      })),
    })
      .then(async (res) => {
        writeVipAccepted(true);
        vip.setAccepted(true);
        await refreshEntitlement();
        if (!res.alreadyAccepted) window.setTimeout(() => setInviteOpen(true), 3000);
      })
      .catch((err) => {
        setPrize(err instanceof Error ? err.message : "Não foi possível liberar o VIP");
      });
  }, [payload, session, user, vip, refreshEntitlement]);

  // Ao recarregar a página o login ainda está carregando: não decidir o acesso antes disso.
  if (authLoading) {
    return (
      <Page>
        <p>Carregando…</p>
      </Page>
    );
  }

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
        {prize ? <p className="qi-report-ai-note">{prize}</p> : null}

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
      <VipInviteModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onGo={() => nav("/vip")}
      />
    </Page>
  );
}
