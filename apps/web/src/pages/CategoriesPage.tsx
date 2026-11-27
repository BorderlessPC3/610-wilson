import { Link } from "react-router-dom";
import { categoriesSeed } from "@qi/config";
import { Card, Page } from "../components/ui";
import { useAuth } from "../services/auth";

export function CategoriesPage() {
  const { user } = useAuth();
  return (
    <Page title="Categorias">
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
          gap: 12,
        }}
      >
        {categoriesSeed.map((c) => (
          <Card key={c.id} style={{ borderTop: `3px solid ${c.color}` }}>
            <h3 style={{ fontSize: "1.1rem", marginBottom: 6 }}>{c.name}</h3>
            <p style={{ fontSize: "0.9rem", opacity: 0.85, marginBottom: 12 }}>
              Explore o domínio e construa evidência de progresso.
            </p>
            {user ? (
              <Link to={`/app/quiz/setup?category=${c.id}`}>Iniciar</Link>
            ) : (
              <Link to="/login">Entrar para jogar</Link>
            )}
          </Card>
        ))}
      </div>
    </Page>
  );
}
