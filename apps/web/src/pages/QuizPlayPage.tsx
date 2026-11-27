import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  currentPublicQuestion,
  getSession,
  submitLocalAnswer,
  type LocalSession,
} from "../services/quizSession";
import { Button, Card, Page } from "../components/ui";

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
      nav(`/app/quiz/${sessionId}/conclusao`, { replace: true });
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
        nav(`/app/quiz/${sessionId}/conclusao`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro");
    }
  }

  return (
    <Page title={current.phase === "bonus" ? "Desafio bônus" : "Quiz"}>
      <Card>
        <p style={{ color: "var(--qi-copper)" }}>
          {current.phase === "bonus" ? "Órbita bônus" : "Categoria"} · {current.index}/{current.total}
        </p>
        <h2 style={{ fontSize: "1.35rem" }}>{current.question.question}</h2>
        <div style={{ display: "grid", gap: 10 }}>
          {current.question.options.map((opt) => {
            const active = selected === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelected(opt.id)}
                style={{
                  textAlign: "left",
                  minHeight: 48,
                  padding: "0.85rem 1rem",
                  borderRadius: 12,
                  border: active
                    ? "1px solid var(--qi-copper)"
                    : "1px solid rgba(196,165,116,0.25)",
                  background: active ? "rgba(196,165,116,0.12)" : "rgba(0,0,0,0.2)",
                  color: "var(--qi-paper)",
                  cursor: "pointer",
                }}
              >
                <strong style={{ marginRight: 8 }}>{opt.id.toUpperCase()}.</strong>
                {opt.text}
              </button>
            );
          })}
        </div>
        {error ? <p style={{ color: "var(--qi-danger)" }}>{error}</p> : null}
        <div style={{ marginTop: 16 }}>
          <Button disabled={!selected} onClick={confirm}>
            Confirmar resposta
          </Button>
        </div>
      </Card>
    </Page>
  );
}
