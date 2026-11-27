import { Link, NavLink } from "react-router-dom";
import { brand } from "@qi/config";
import { useAuth } from "../services/auth";
import { Button, DemoBanner } from "./ui";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout, entitlement, isAdmin } = useAuth();

  return (
    <div>
      <DemoBanner />
      <header
        style={{
          display: "flex",
          gap: "1rem",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0.9rem 1rem",
          borderBottom: "1px solid rgba(196,165,116,0.15)",
          position: "sticky",
          top: 0,
          backdropFilter: "blur(10px)",
          background: "rgba(14,20,18,0.85)",
          zIndex: 20,
        }}
      >
        <Link to="/" style={{ color: "var(--qi-paper)", fontFamily: "var(--qi-font-display)", fontSize: "1.25rem" }}>
          {brand.name}
        </Link>
        <nav style={{ display: "flex", gap: "0.85rem", flexWrap: "wrap", alignItems: "center" }}>
          <NavLink to="/como-funciona">Como funciona</NavLink>
          <NavLink to="/categorias">Categorias</NavLink>
          <NavLink to="/planos">Planos</NavLink>
          {user ? (
            <>
              <NavLink to="/app">Dashboard</NavLink>
              <NavLink to="/app/mapa">Atlas</NavLink>
              {isAdmin ? <NavLink to="/admin">Admin</NavLink> : null}
              {entitlement.premium ? (
                <span style={{ color: "var(--qi-progress)", fontSize: "0.85rem" }}>Premium</span>
              ) : null}
              <Button variant="ghost" onClick={() => void logout()}>
                Sair
              </Button>
            </>
          ) : (
            <>
              <NavLink to="/login">Entrar</NavLink>
              <NavLink to="/cadastro">Criar conta</NavLink>
            </>
          )}
        </nav>
      </header>
      {children}
      <footer style={{ padding: "2rem 1rem", opacity: 0.7, textAlign: "center", fontSize: "0.9rem" }}>
        <div>
          <Link to="/privacidade">Privacidade</Link> · <Link to="/termos">Termos</Link> ·{" "}
          <Link to="/faq">FAQ</Link>
        </div>
        <div style={{ marginTop: 8 }}>{brand.tagline}</div>
      </footer>
    </div>
  );
}
