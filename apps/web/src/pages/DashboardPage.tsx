import { Link } from "react-router-dom";
import { categoriesSeed } from "@qi/config";
import { useAuth } from "../services/auth";
import { listUserSessions } from "../services/quizSession";
import { AiDevNotice, Button, Card, Page } from "../components/ui";

export function DashboardPage() {
  const { user, entitlement } = useAuth();
  const sessions = user ? listUserSessions(user.uid) : [];
  const completed = sessions.filter((s) => s.status === "COMPLETED").length;
  const cats = new Set(sessions.map((s) => s.categoryId)).size;

  return (
    <Page title="Dashboard">
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))" }}>
        <Card>
          <h2 style={{ fontSize: "1.2rem" }}>Participação</h2>
          <p>Sessões concluídas: {completed}</p>
          <p>Categorias exploradas: {cats}</p>
          {!entitlement.premium ? (
            <p style={{ opacity: 0.8 }}>Indicadores de desempenho ficam no relatório Premium.</p>
          ) : (
            <p style={{ color: "var(--qi-progress)" }}>Premium ativo (demonstração ou assinatura).</p>
          )}
        </Card>
        <Card>
          <h2 style={{ fontSize: "1.2rem" }}>Começar</h2>
          <Link to="/app/quiz/setup">
            <Button>Novo quiz</Button>
          </Link>
          <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link to="/app/mapa">Atlas</Link>
            <Link to="/app/historico">Histórico</Link>
            <Link to="/app/assinatura">Assinatura</Link>
          </div>
        </Card>
      </div>
      <div style={{ marginTop: 16 }}>
        <AiDevNotice />
      </div>
      <h2 style={{ marginTop: 28 }}>Categorias rápidas</h2>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {categoriesSeed.slice(0, 8).map((c) => (
          <Link key={c.id} to={`/app/quiz/setup?category=${c.id}`}>
            <Button variant="ghost">{c.name}</Button>
          </Link>
        ))}
      </div>
    </Page>
  );
}
