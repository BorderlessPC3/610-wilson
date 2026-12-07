import { useEffect, useState } from "react";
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
  const [credits, setCredits] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!entitlement.premium || !sessions.length) {
      setCredits({});
      return;
    }
    let cancelled = false;
    void (async () => {
      const next: Record<string, number> = {};
      for (const s of sessions) {
        try {
          if (s.scoredDetails?.length) {
            for (const d of s.scoredDetails) {
              if (d.correct) next[d.categoryId] = (next[d.categoryId] ?? 0) + 1;
            }
            continue;
          }
          const { result } = await buildProtectedResult(s);
          for (const [cat, value] of Object.entries(result.progress.categoryCredits)) {
            next[cat] = (next[cat] ?? 0) + value;
          }
        } catch {
          // ignore incomplete
        }
      }
      if (!cancelled) setCredits(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [entitlement.premium, user?.uid, sessions.map((s) => s.id).join("|")]);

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

  const data = categoriesSeed.map((c) => ({
    subject: c.name,
    value: Math.min(100, credits[c.id] ?? 0),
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
