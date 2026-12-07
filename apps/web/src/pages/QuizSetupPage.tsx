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
  const [loading, setLoading] = useState(false);

  const cat = useMemo(
    () => categoriesSeed.find((c) => c.id === categoryId),
    [categoryId],
  );

  async function start() {
    setError("");
    setLoading(true);
    try {
      const owner = user?.uid ?? "guest";
      const session = await createSession(owner, categoryId);
      nav(`/quiz/${session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao criar sessão");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Page title="Configurar quiz">
      <Card>
        <p>
          A IA gera as perguntas na hora (categoria + bônus). Pode jogar sem criar conta. O
          relatório detalhado é opcional e pago só no final.
        </p>
        {!user ? (
          <p className="qi-serif" style={{ fontSize: "1.05rem" }}>
            Sem cadastro para jogar. Conta só se quiser desbloquear o resultado.
          </p>
        ) : null}
        <label>
          Categoria
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="qi-field"
            style={{ marginTop: 8 }}
            disabled={loading}
          >
            {categoriesSeed.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        {loading ? (
          <p style={{ marginTop: 12, color: "var(--qi-accent)" }}>
            Gerando perguntas com a IA… isso leva alguns segundos.
          </p>
        ) : null}
        {error ? <p style={{ color: "var(--qi-danger)" }}>{error}</p> : null}
        <div style={{ marginTop: 16 }}>
          <Button onClick={() => void start()} style={{ width: "100%" }} disabled={loading}>
            {loading ? "Gerando…" : "▶ Iniciar agora"}
          </Button>
        </div>
      </Card>
    </Page>
  );
}
