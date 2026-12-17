import { Link } from "react-router-dom";
import { categoriesSeed } from "@qi/config";
import { useAuth } from "../services/auth";
import { ALL_THEMES_ID, listUserSessions } from "../services/quizSession";
import { Card, Page } from "../components/ui";

export function HistoryPage() {
  const { user } = useAuth();
  const sessions = user ? listUserSessions(user.uid) : [];

  return (
    <Page title="Histórico">
      <Card>
        {sessions.length === 0 ? <p>Nenhuma sessão ainda.</p> : null}
        <ul>
          {sessions.map((s) => {
            const cat =
              s.categoryId === ALL_THEMES_ID
                ? "Todos os temas"
                : (categoriesSeed.find((c) => c.id === s.categoryId)?.name ?? s.categoryId);
            return (
              <li key={s.id} style={{ marginBottom: 10 }}>
                {cat} · {s.status} · {new Date(s.createdAt).toLocaleString("pt-BR")}
                {s.status === "CATEGORY_IN_PROGRESS" || s.status === "BONUS_IN_PROGRESS" ? (
                  <>
                    {" "}
                    · <Link to={`/app/quiz/${s.id}`}>Retomar</Link>
                  </>
                ) : null}
              </li>
            );
          })}
        </ul>
      </Card>
    </Page>
  );
}
