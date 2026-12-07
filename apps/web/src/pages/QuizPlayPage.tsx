import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  currentPublicQuestion,
  getSession,
  submitLocalAnswer,
  type LocalSession,
} from "../services/quizSession";
import { Button, Page } from "../components/ui";

export function QuizPlayPage() {
  const { sessionId = "" } = useParams();
  const nav = useNavigate();
  const [session, setSession] = useState<LocalSession | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const s = getSession(sessionId);
    setSession(s);
    if (s?.status === "COMPLETED") {
      nav(`/quiz/${sessionId}/conclusao`, { replace: true });
    }
  }, [sessionId, nav]);

  if (!session) {
    return (
      <Page title="Sessão">
        <p>Sessão não encontrada neste dispositivo.</p>
      </Page>
    );
  }

  const current = currentPublicQuestion(session);
  if (!current) {
    return (
      <Page title="Quiz">
        <p>Preparando próxima etapa…</p>
      </Page>
    );
  }

  function confirm() {
    if (!selected) return;
    try {
      const updated = submitLocalAnswer(sessionId, selected);
      setSelected(null);
      setSession({ ...updated });
      if (updated.status === "COMPLETED") {
        nav(`/quiz/${sessionId}/conclusao`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro");
    }
  }

  const pct = Math.round((current.index / current.total) * 100);

  return (
    <Page>
      <div className="qi-quiz-stage">
        <div className="qi-quiz-progress">
          <span>
            {current.phase === "bonus" ? "Bônus" : "Pergunta"} {current.index} de {current.total}
          </span>
          <div className="qi-quiz-progress-bar" aria-hidden>
            <span style={{ width: `${pct}%` }} />
          </div>
          <span className="qi-pill" style={{ background: "rgba(255,255,255,0.2)", color: "#fff" }}>
            {current.phase === "bonus" ? "ÓRBITA" : "ATLAS"}
          </span>
        </div>

        <div style={{ padding: "1.35rem 1.25rem 1.5rem" }}>
          <p className="qi-serif" style={{ fontSize: "1.05rem", color: "var(--qi-muted)", marginBottom: 8 }}>
            {current.phase === "bonus"
              ? "Desafio bônus · performance aprofundada"
              : "Qual alternativa mais te caracteriza neste domínio?"}
          </p>
          <h2 className="qi-display" style={{ fontSize: "clamp(1.35rem, 3vw, 1.85rem)", marginBottom: 18 }}>
            {current.question.question}
          </h2>

          <div style={{ display: "grid", gap: 10 }}>
            {current.question.options.map((opt) => {
              const active = selected === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  className={`qi-option${active ? " is-active" : ""}`}
                  onClick={() => setSelected(opt.id)}
                >
                  <strong style={{ marginRight: 8, color: "var(--qi-accent-strong)" }}>
                    {opt.id.toUpperCase()}.
                  </strong>
                  {opt.text}
                </button>
              );
            })}
          </div>

          {error ? <p style={{ color: "var(--qi-danger)", marginTop: 12 }}>{error}</p> : null}

          <div style={{ marginTop: 18 }}>
            <Button disabled={!selected} onClick={confirm} style={{ width: "100%" }}>
              Confirmar resposta
            </Button>
          </div>
        </div>
      </div>
    </Page>
  );
}
