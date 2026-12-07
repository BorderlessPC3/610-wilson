import { Link } from "react-router-dom";
import { brand, categoriesSeed } from "@qi/config";
import { AiDevNotice, Button, Page } from "../components/ui";
import { coverFor } from "../data/categoryCovers";

const featured = categoriesSeed.slice(0, 3);

function fakeStats(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return {
    views: `${(12 + (h % 80)).toFixed(1)}k`,
    comments: String(8 + (h % 40)),
    likes: String(20 + (h % 90)),
  };
}

export function LandingPage() {
  const startTo = "/quiz/setup?category=history";

  return (
    <Page>
      <section className="qi-hero-card qi-rise" style={{ padding: "2.25rem", marginBottom: "2rem" }}>
        <span className="qi-pill" style={{ background: "rgba(255,255,255,0.16)", color: "#fff" }}>
          Atlas intelectual
        </span>
        <h1
          className="qi-display"
          style={{ fontSize: "clamp(2.4rem, 6vw, 4rem)", maxWidth: 680, marginTop: 16, color: "#fff" }}
        >
          {brand.name}
        </h1>
        <p className="qi-serif" style={{ fontSize: "clamp(1.25rem, 2.5vw, 1.55rem)", maxWidth: 560, color: "rgba(255,255,255,0.92)" }}>
          {brand.tagline}. Cinco universos: esporte, política, matemática, geografia e história.
        </p>
        <p style={{ color: "rgba(255,255,255,0.72)", marginBottom: 20 }}>
          Jogue sem conta · relatório opcional R$&nbsp;19,90 · 5 categorias
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", position: "relative", zIndex: 1 }}>
          <Link to={startTo}>
            <Button variant="coral" style={{ minWidth: 190, fontSize: "1.05rem" }}>
              ▶ Jogar agora
            </Button>
          </Link>
          <Link to="/como-funciona">
            <Button
              variant="ghost"
              style={{ borderColor: "rgba(255,255,255,0.45)", color: "#fff", background: "rgba(0,0,0,0.25)" }}
            >
              Como funciona
            </Button>
          </Link>
        </div>
      </section>

      <section className="qi-rise qi-rise-delay-1" style={{ marginBottom: "1.85rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 12 }}>
          <div>
            <h2 className="qi-display" style={{ marginBottom: 4, fontSize: "1.75rem" }}>
              Em destaque
            </h2>
            <p className="qi-serif" style={{ margin: 0, fontSize: "1.1rem" }}>
              Trilhas para começar hoje.
            </p>
          </div>
          <Link to="/categorias">Ver tudo →</Link>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 14,
            marginTop: 16,
          }}
        >
          {featured.map((c) => {
            const s = fakeStats(c.id);
            return (
              <Link
                key={c.id}
                to={`/quiz/setup?category=${c.id}`}
                style={{ textDecoration: "none", color: "inherit" }}
              >
                <article className="qi-card-quiz" style={{ width: "100%" }}>
                  <div
                    className="qi-card-cover"
                    style={{
                      height: 180,
                      ["--qi-cover" as string]: coverFor(c.id, c.color),
                    }}
                  >
                    <div className="qi-card-stats">
                      <span>👁 {s.views}</span>
                      <span>💬 {s.comments}</span>
                      <span>♥ {s.likes}</span>
                    </div>
                  </div>
                  <div style={{ padding: "0.95rem 1rem 1.15rem" }}>
                    <div className="qi-pill" style={{ marginBottom: 8 }}>
                      UNIVERSO
                    </div>
                    <h3 style={{ fontSize: "1.1rem", marginBottom: 6, color: "var(--qi-ink)" }}>
                      Quiz de {c.name}
                    </h3>
                    <p style={{ margin: 0, fontSize: "0.92rem" }}>Perguntas geradas na hora</p>
                  </div>
                </article>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="qi-rise qi-rise-delay-2" style={{ marginBottom: "1.85rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h2 className="qi-display" style={{ margin: 0, fontSize: "1.4rem" }}>
              Os 5 universos
            </h2>
            <span className="qi-pill">OFICIAL</span>
          </div>
          <Link to="/categorias">Ver tudo →</Link>
        </div>
        <div className="qi-row-scroll" style={{ marginTop: 14 }}>
          {categoriesSeed.map((c) => {
            const s = fakeStats(`all-${c.id}`);
            return (
              <Link
                key={c.id}
                to={`/quiz/setup?category=${c.id}`}
                style={{ textDecoration: "none", color: "inherit" }}
              >
                <article className="qi-card-quiz">
                  <div
                    className="qi-card-cover"
                    style={{ ["--qi-cover" as string]: coverFor(c.id, c.color) }}
                  >
                    <div className="qi-card-stats">
                      <span>👁 {s.views}</span>
                      <span>♥ {s.likes}</span>
                    </div>
                  </div>
                  <div style={{ padding: "0.9rem 0.95rem 1.05rem" }}>
                    <h3 style={{ fontSize: "1.02rem", marginBottom: 4, color: "var(--qi-ink)" }}>{c.name}</h3>
                    <p style={{ margin: 0, fontSize: "0.85rem" }}>Iniciar sessão →</p>
                  </div>
                </article>
              </Link>
            );
          })}
        </div>
      </section>

      <AiDevNotice />
    </Page>
  );
}
