import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { categoriesSeed } from "@qi/config";
import { useAuth } from "../services/auth";
import { createSession } from "../services/quizSession";
import { Button, Card, Page } from "../components/ui";

export function QuizSetupPage() {
  const [params] = useSearchParams();
  const initial = params.get("category") ?? "history";
  const [categoryId, setCategoryId] = useState(initial);
  const { user } = useAuth();
  const nav = useNavigate();
  const [error, setError] = useState("");

  const cat = useMemo(
    () => categoriesSeed.find((c) => c.id === categoryId),
    [categoryId],
  );

  function start() {
    if (!user) return;
    try {
      const session = createSession(user.uid, categoryId);
      nav(`/app/quiz/${session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao criar sessão");
    }
  }

  return (
    <Page title="Configurar quiz">
      <Card>
        <p>
          10 perguntas de {cat?.name ?? categoryId} + 5 bônus. Relatórios detalhados são pagos. Sem
          feedback de acerto/erro durante a sessão.
        </p>
        <label>
          Categoria
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            style={{
              display: "block",
              width: "100%",
              marginTop: 8,
              minHeight: 44,
              borderRadius: 10,
              background: "#0E1412",
              color: "var(--qi-paper)",
              border: "1px solid rgba(196,165,116,0.35)",
              padding: "0.5rem",
            }}
          >
            {categoriesSeed.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        {error ? <p style={{ color: "var(--qi-danger)" }}>{error}</p> : null}
        <div style={{ marginTop: 16 }}>
          <Button onClick={start}>Iniciar sessão</Button>
        </div>
      </Card>
    </Page>
  );
}
