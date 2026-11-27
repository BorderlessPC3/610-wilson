import { useAuth } from "../services/auth";
import { listUserSessions } from "../services/quizSession";
import { Card, Page } from "../components/ui";

export function AchievementsPage() {
  const { user, entitlement } = useAuth();
  const sessions = user ? listUserSessions(user.uid) : [];
  const completed = sessions.filter((s) => s.status === "COMPLETED").length;
  const cats = new Set(sessions.map((s) => s.categoryId)).size;

  return (
    <Page title="Conquistas">
      <Card>
        <p>Participação (visível no plano Free):</p>
        <ul>
          <li>Sessões concluídas: {completed}</li>
          <li>Categorias exploradas: {cats}</li>
        </ul>
        {!entitlement.premium ? (
          <p>
            XP, medalhas e níveis detalhados permanecem no Premium para não reconstruir o desempenho
            bloqueado.
          </p>
        ) : (
          <p>Premium: coleção de categorias e missões de exploração liberadas para visualização.</p>
        )}
      </Card>
    </Page>
  );
}
