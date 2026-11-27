import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from "recharts";
import { categoriesSeed } from "@qi/config";
import { useAuth } from "../services/auth";
import { listUserSessions, buildProtectedResult } from "../services/quizSession";
import { Card, Page } from "../components/ui";

export function AtlasPage() {
  const { user, entitlement } = useAuth();
  const sessions = user ? listUserSessions(user.uid).filter((s) => s.status === "COMPLETED") : [];

  if (!entitlement.premium) {
    return (
      <Page title="Atlas de conhecimento">
        <Card>
          <p>
            O mapa detalhado de progresso é um benefício Premium. Como usuário gratuito você pode ver
            categorias exploradas: {new Set(sessions.map((s) => s.categoryId)).size}.
          </p>
        </Card>
      </Page>
    );
  }

  const credits: Record<string, number> = {};
  for (const s of sessions) {
    try {
      const { result } = buildProtectedResult(s);
      for (const [cat, value] of Object.entries(result.progress.categoryCredits)) {
        credits[cat] = (credits[cat] ?? 0) + value;
      }
    } catch {
      // ignore incomplete
    }
  }

  const data = categoriesSeed.slice(0, 8).map((c) => ({
    subject: c.name,
    value: Math.min(100, (credits[c.id] ?? 0)),
  }));

  return (
    <Page title="Atlas de conhecimento">
      <Card style={{ height: 380 }}>
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={data}>
            <PolarGrid stroke="rgba(196,165,116,0.25)" />
            <PolarAngleAxis dataKey="subject" tick={{ fill: "#F4F0E6", fontSize: 11 }} />
            <Radar dataKey="value" stroke="#C4A574" fill="#7D9B8A" fillOpacity={0.45} />
          </RadarChart>
        </ResponsiveContainer>
      </Card>
      <Card style={{ marginTop: 12 }}>
        <h2 style={{ fontSize: "1.1rem" }}>Progressão por categoria (créditos)</h2>
        <ul>
          {categoriesSeed.map((c) => (
            <li key={c.id}>
              {c.name}: {credits[c.id] ?? 0} créditos
            </li>
          ))}
        </ul>
      </Card>
    </Page>
  );
}
