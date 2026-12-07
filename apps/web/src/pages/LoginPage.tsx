import { FormEvent, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../services/auth";
import { claimGuestOneShots, peekPendingUnlockSession } from "../services/localEntitlements";
import { Button, Card, Page } from "../components/ui";
import { auth } from "../services/firebase";

export function LoginPage() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await login(email, password);
      const uid = auth.currentUser?.uid;
      if (uid) claimGuestOneShots(uid);
      const pending = peekPendingUnlockSession();
      if (next) nav(next);
      else if (pending) nav(`/quiz/${pending}/checkout`);
      else nav("/app");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha no login");
    }
  }

  return (
    <Page title="Entrar">
      <Card style={{ maxWidth: 420 }}>
        <form onSubmit={onSubmit} style={{ display: "grid", gap: 12 }}>
          <label>
            E-mail
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="qi-field"
            />
          </label>
          <label>
            Senha
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="qi-field"
            />
          </label>
          {error ? <p style={{ color: "var(--qi-danger)" }}>{error}</p> : null}
          <Button type="submit">Entrar</Button>
        </form>
        <p style={{ marginTop: 12 }}>
          <Link to="/recuperar-senha">Recuperar senha</Link> ·{" "}
          <Link to={next ? `/cadastro?next=${encodeURIComponent(next)}` : "/cadastro"}>Criar conta</Link>
        </p>
      </Card>
    </Page>
  );
}
