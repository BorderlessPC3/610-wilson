import { FormEvent, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { brand } from "@qi/config";
import { useAuth } from "../services/auth";
import { useVipAccess } from "../services/vipAccess";
import { Button, DemoBanner } from "./ui";
import { ThemeToggle } from "./ThemeToggle";

function navClass({ isActive }: { isActive: boolean }) {
  return `qi-nav-link${isActive ? " is-active" : ""}`;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout, entitlement, isAdmin } = useAuth();
  const { accepted: vipAccepted } = useVipAccess();
  const [q, setQ] = useState("");
  const nav = useNavigate();

  function onSearch(e: FormEvent) {
    e.preventDefault();
    nav(q.trim() ? `/categorias?q=${encodeURIComponent(q.trim())}` : "/categorias");
  }

  return (
    <div>
      <DemoBanner />
      <header className="qi-shell-header">
        <div
          className="qi-container"
          style={{
            display: "flex",
            gap: "0.85rem",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0.85rem 0",
            flexWrap: "wrap",
          }}
        >
          <Link
            to="/"
            className="qi-display"
            style={{
              color: "var(--qi-ink)",
              fontSize: "1.35rem",
              textDecoration: "none",
              letterSpacing: "-0.04em",
            }}
          >
            {brand.name}
          </Link>

          <form className="qi-search" onSubmit={onSearch} role="search">
            <span aria-hidden>⌕</span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar categorias e quizzes…"
              aria-label="Buscar"
            />
          </form>

          <nav className="qi-nav" aria-label="Principal">
            <NavLink to="/categorias" className={navClass}>
              Categorias
            </NavLink>
            <NavLink to="/vip" className={navClass}>
              <span className={vipAccepted ? "qi-vip-nav is-live" : "qi-vip-nav"}>Área VIP</span>
            </NavLink>
            {user && vipAccepted ? (
              <NavLink to="/vip/credito" className={navClass}>
                Meu crédito
              </NavLink>
            ) : null}
            <ThemeToggle />
            {user ? (
              <>
                <Link to="/app">
                  <Button>Dashboard</Button>
                </Link>
                {isAdmin ? (
                  <Link to="/admin">
                    <Button variant="ghost">Admin</Button>
                  </Link>
                ) : null}
                {entitlement.premium ? (
                  <span
                    className="qi-pill"
                    style={{ background: "var(--qi-coral-soft)", color: "var(--qi-coral)", minHeight: 40 }}
                  >
                    Premium
                  </span>
                ) : null}
                <Button variant="ghost" onClick={() => void logout()}>
                  Sair
                </Button>
              </>
            ) : (
              <>
                <Link to="/cadastro">
                  <Button>Começar</Button>
                </Link>
                <Link to="/login">
                  <Button variant="ghost">Entrar</Button>
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      {children}
      <footer
        style={{
          padding: "2.5rem 1rem",
          textAlign: "center",
          borderTop: "1px solid var(--qi-border)",
          marginTop: "2rem",
        }}
      >
        <div style={{ fontFamily: "var(--qi-font-serif)", fontSize: "1.35rem", color: "var(--qi-ink)" }}>
          {brand.tagline}
        </div>
        <div style={{ marginTop: 12, display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
          <Link to="/privacidade">Privacidade</Link>
          <Link to="/termos">Termos</Link>
          <Link to="/faq">FAQ</Link>
        </div>
      </footer>
    </div>
  );
}
