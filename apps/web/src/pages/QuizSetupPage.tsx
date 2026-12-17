import { useMemo, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { categoriesSeed, scoringConfig } from "@qi/config";
import { useAuth } from "../services/auth";
import { ALL_THEMES_ID, createSession } from "../services/quizSession";
import { shouldEaseQuestions } from "../services/attemptGate";
import { useVipAccess } from "../services/vipAccess";
import { Button, Card, Page } from "../components/ui";

export function QuizSetupPage() {
  const [params] = useSearchParams();
  const categoryId = params.get("category") ?? "";
  const { user } = useAuth();
  const vip = useVipAccess();
  const nav = useNavigate();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const allowed =
    categoryId === ALL_THEMES_ID ||
    categoriesSeed.some((c) => c.id === categoryId);

  const cat = useMemo(
    () => categoriesSeed.find((c) => c.id === categoryId),
    [categoryId],
  );
  const themeLabel = categoryId === ALL_THEMES_ID ? "Todos os temas" : (cat?.name ?? "");

  if (!categoryId || !allowed) {
    return <Navigate to="/categorias" replace />;
  }

  // Quem já é VIP só joga apostando.
  if (user && vip.accepted) {
    return <Navigate to={`/vip?category=${categoryId}`} replace />;
  }

  async function start() {
    setError("");
    setLoading(true);
    try {
      const owner = user?.uid ?? "guest";
      const session = await createSession(owner, categoryId, {
        ease: shouldEaseQuestions(),
      });
      nav(`/quiz/${session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao criar sessão");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Page title={themeLabel}>
      <Card>
        <p className="qi-serif" style={{ fontSize: "1.25rem", marginTop: 0 }}>
          {themeLabel}
        </p>
        <p>
          {scoringConfig.mainQuestions} perguntas, {scoringConfig.secondsPerQuestion} segundos cada.
          Sem perguntas gerais no final.
        </p>
        {!user ? (
          <p className="qi-serif" style={{ fontSize: "1.05rem" }}>
            Sem cadastro para jogar. Conta só se quiser desbloquear o resultado.
          </p>
        ) : null}
        {shouldEaseQuestions() ? (
          <p style={{ color: "var(--qi-accent)", fontSize: "0.95rem" }}>
            Nesta rodada as perguntas vêm mais fáceis, até você fechar 8 acertos.
          </p>
        ) : null}
        {loading ? (
          <p style={{ marginTop: 12, color: "var(--qi-accent)" }}>
            Gerando perguntas reais com a IA… isso leva alguns segundos.
          </p>
        ) : null}
        {error ? (
          <p style={{ color: "var(--qi-danger)", marginTop: 12 }}>
            {error}
            <br />
            <span style={{ color: "var(--qi-muted)", fontSize: "0.9rem" }}>
              Sem perguntas de demonstração. Tente novamente.
            </span>
          </p>
        ) : null}
        <div style={{ marginTop: 16 }}>
          <Button onClick={() => void start()} style={{ width: "100%" }} disabled={loading}>
            {loading ? "Gerando…" : "Iniciar quiz"}
          </Button>
        </div>
      </Card>
    </Page>
  );
}
