import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { scoringConfig } from "@qi/config";
import {
  currentPublicQuestion,
  getSession,
  submitLocalAnswer,
  type LocalSession,
} from "../services/quizSession";
import { Button, Page } from "../components/ui";

const SECONDS = scoringConfig.secondsPerQuestion;
const URGENT_SECONDS = scoringConfig.urgentSeconds;

function afterQuizPath(session: LocalSession) {
  // Aposta VIP vai direto ao relatório: é lá que ela é liquidada.
  return session.vipBet ? `/quiz/${session.id}/relatorio` : `/quiz/${session.id}/conclusao`;
}

export function QuizPlayPage() {
  const { sessionId = "" } = useParams();
  const nav = useNavigate();
  const [session, setSession] = useState<LocalSession | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [seconds, setSeconds] = useState<number>(SECONDS);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const selectedRef = useRef<string | null>(null);

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(() => {
    const s = getSession(sessionId);
    setSession(s);
    if (s?.status === "COMPLETED") {
      nav(afterQuizPath(s), { replace: true });
    }
  }, [sessionId, nav]);

  const current = session ? currentPublicQuestion(session) : null;
  const questionId = current?.question.id;

  useEffect(() => {
    if (!questionId) return;
    lock.current = false;
    setSelected(null);
    setSeconds(SECONDS);
    const started = Date.now();
    const timer = window.setInterval(() => {
      const left = Math.max(0, SECONDS - Math.floor((Date.now() - started) / 1000));
      setSeconds(left);
      if (left <= 0) {
        window.clearInterval(timer);
        commit(selectedRef.current);
      }
    }, 200);
    return () => window.clearInterval(timer);
    // commit is stable enough for this question tick
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionId, sessionId]);

  function commit(optionId: string | null) {
    if (lock.current) return;
    lock.current = true;
    try {
      const updated = submitLocalAnswer(sessionId, optionId ?? "");
      setSelected(null);
      setSession({ ...updated });
      if (updated.status === "COMPLETED") {
        nav(afterQuizPath(updated));
      }
    } catch (err) {
      lock.current = false;
      setError(err instanceof Error ? err.message : "Erro");
    }
  }

  if (!session) {
    return (
      <Page title="Sessão">
        <p>Sessão não encontrada neste dispositivo.</p>
      </Page>
    );
  }

  if (!current) {
    return (
      <Page title="Quiz">
        <p>Preparando próxima etapa…</p>
      </Page>
    );
  }

  const pct = Math.round((current.index / current.total) * 100);
  const urgent = seconds <= URGENT_SECONDS;

  return (
    <Page className="qi-quiz-page">
      {urgent ? <div className="qi-urgent-flash" aria-hidden /> : null}
      <div className="qi-quiz-stage">
        <div className="qi-quiz-progress">
          <span>
            Pergunta {current.index} de {current.total}
          </span>
          <div className="qi-quiz-progress-bar" aria-hidden>
            <span style={{ width: `${pct}%` }} />
          </div>
          <span className={`qi-timer${urgent ? " is-urgent" : ""}`} aria-live="polite">
            {seconds}s
          </span>
        </div>

        <div className="qi-quiz-body">
          <p className="qi-serif qi-quiz-hint">
            {SECONDS} segundos para responder. Sem bloco geral no final.
          </p>
          <h2 className="qi-display qi-quiz-question">{current.question.question}</h2>

          <div className="qi-quiz-options">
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

          <div className="qi-quiz-actions">
            <Button disabled={!selected} onClick={() => commit(selected)} style={{ width: "100%" }}>
              Confirmar resposta
            </Button>
          </div>
        </div>
      </div>
    </Page>
  );
}
