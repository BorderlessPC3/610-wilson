import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { categoriesSeed } from "@qi/config";
import { Page } from "../components/ui";
import { coverFor } from "../data/categoryCovers";
import { useAuth } from "../services/auth";
import { ALL_THEMES_ID } from "../services/quizSession";
import { useVipAccess } from "../services/vipAccess";

export function CategoriesPage() {
  const [params] = useSearchParams();
  const q = (params.get("q") ?? "").trim().toLowerCase();
  const { user } = useAuth();
  const vip = useVipAccess();
  const isVip = Boolean(user) && vip.accepted;
  const target = (id: string) => (isVip ? `/vip?category=${id}` : `/quiz/setup?category=${id}`);

  const list = useMemo(() => {
    if (!q) return categoriesSeed;
    return categoriesSeed.filter(
      (c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q),
    );
  }, [q]);

  return (
    <Page title="Categorias">
      <p className="qi-serif" style={{ fontSize: "1.2rem", marginTop: -4 }}>
        Escolha um tema ou jogue todos juntos.
      </p>
      {q ? (
        <p style={{ marginBottom: 16 }}>
          Resultados para “{params.get("q")}”: {list.length}
        </p>
      ) : null}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
          gap: 14,
        }}
      >
        {!q || "todos os temas".includes(q) ? (
          <Link
            to={target(ALL_THEMES_ID)}
            style={{ textDecoration: "none", color: "inherit" }}
          >
            <article className="qi-card-quiz" style={{ width: "100%" }}>
              <div
                className="qi-card-cover"
                style={{
                  ["--qi-cover" as string]:
                    "linear-gradient(135deg, #0d8f7c, #ff6a45 70%, #101820)",
                }}
              >
                <span className="qi-pill" style={{ background: "rgba(255,255,255,0.18)", color: "#fff" }}>
                  MISTO
                </span>
              </div>
              <div style={{ padding: "0.95rem 1rem 1.1rem" }}>
                <h3 style={{ fontSize: "1.1rem", marginBottom: 6, color: "var(--qi-ink)" }}>
                  Todos os temas
                </h3>
                <p style={{ fontSize: "0.9rem", margin: 0 }}>Esporte, política, matemática, geografia e história →</p>
              </div>
            </article>
          </Link>
        ) : null}
        {list.map((c) => (
          <Link
            key={c.id}
            to={target(c.id)}
            style={{ textDecoration: "none", color: "inherit" }}
          >
            <article className="qi-card-quiz" style={{ width: "100%" }}>
              <div
                className="qi-card-cover"
                style={{ ["--qi-cover" as string]: coverFor(c.id, c.color) }}
              >
                <span className="qi-pill" style={{ background: "rgba(255,255,255,0.18)", color: "#fff" }}>
                  UNIVERSO
                </span>
              </div>
              <div style={{ padding: "0.95rem 1rem 1.1rem" }}>
                <h3 style={{ fontSize: "1.1rem", marginBottom: 6, color: "var(--qi-ink)" }}>{c.name}</h3>
                <p style={{ fontSize: "0.9rem", margin: 0 }}>{isVip ? "Apostar neste tema →" : "Jogar sem conta →"}</p>
              </div>
            </article>
          </Link>
        ))}
      </div>
    </Page>
  );
}
