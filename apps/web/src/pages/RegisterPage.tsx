import { FormEvent, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { brand } from "@qi/config";
import { useAuth } from "../services/auth";
import {
  claimGuestOneShots,
  peekPendingUnlockSession,
} from "../services/localEntitlements";
import { Button, Card, Page } from "../components/ui";
import { auth } from "../services/firebase";

export function RegisterPage() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next");
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await register(email, password, name, city);
      const uid = auth.currentUser?.uid;
      if (uid) claimGuestOneShots(uid);
      const pending = peekPendingUnlockSession();
      if (next) {
        nav(next);
      } else if (pending) {
        nav(`/quiz/${pending}/checkout`);
      } else {
        nav("/app/onboarding");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha no cadastro");
    }
  }

  return (
    <Page narrow>
      <div style={{ textAlign: "center", marginBottom: 18 }}>
        <div className="qi-display" style={{ fontSize: "1.5rem", color: "var(--qi-accent-strong)" }}>
          {brand.name}
        </div>
        <h1 className="qi-display" style={{ fontSize: "clamp(1.8rem, 4vw, 2.4rem)", marginTop: 8 }}>
          Criar conta
        </h1>
        <p className="qi-serif" style={{ fontSize: "1.15rem", margin: 0 }}>
          {next
            ? "Crie sua conta gratuita para concluir o pagamento e ver o resultado."
            : "Tudo o que torna seu atlas único, é seu."}
        </p>
      </div>
      <Card style={{ maxWidth: 440, margin: "0 auto" }}>
        <form onSubmit={onSubmit} style={{ display: "grid", gap: 14 }}>
          <label>
            Nome
            <input required value={name} onChange={(e) => setName(e.target.value)} className="qi-field" />
          </label>
          <label>
            Cidade
            <input required value={city} onChange={(e) => setCity(e.target.value)} className="qi-field" />
          </label>
          <label>
            E-mail
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="qi-field" />
          </label>
          <label>
            Senha
            <input
              required
              minLength={6}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="qi-field"
            />
          </label>
          {error ? <p style={{ color: "var(--qi-danger)" }}>{error}</p> : null}
          <Button type="submit" style={{ width: "100%" }}>
            {next ? "Criar conta e continuar" : "Criar conta"}
          </Button>
        </form>
        <p style={{ marginTop: 14, marginBottom: 0, textAlign: "center" }}>
          Já tem conta?{" "}
          <Link to={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}>Entrar</Link>
        </p>
      </Card>
    </Page>
  );
}
