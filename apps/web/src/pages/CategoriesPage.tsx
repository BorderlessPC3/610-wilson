import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { categoriesSeed } from "@qi/config";
import { Page } from "../components/ui";
import { coverFor } from "../data/categoryCovers";

export function CategoriesPage() {
  const [params] = useSearchParams();
  const q = (params.get("q") ?? "").trim().toLowerCase();

  const list = useMemo(() => {
    if (!q) return categoriesSeed;
    return categoriesSeed.filter(
      (c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q),
    );
  }, [q]);

  return (
    <Page title="Categorias">
      <p className="qi-serif" style={{ fontSize: "1.2rem", marginTop: -4 }}>
        Escolha um universo e comece sua sessão.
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
        {list.map((c) => (
          <Link
            key={c.id}
            to={`/quiz/setup?category=${c.id}`}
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
                <p style={{ fontSize: "0.9rem", margin: 0 }}>Jogar sem conta →</p>
              </div>
            </article>
          </Link>
        ))}
      </div>
    </Page>
  );
}
