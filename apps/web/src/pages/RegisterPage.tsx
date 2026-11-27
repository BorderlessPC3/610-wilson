import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../services/auth";
import { Button, Card, Page } from "../components/ui";

export function RegisterPage() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await register(email, password, name);
      nav("/app/onboarding");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha no cadastro");
    }
  }

  return (
    <Page title="Criar conta">
      <Card style={{ maxWidth: 420 }}>
        <form onSubmit={onSubmit} style={{ display: "grid", gap: 12 }}>
          <label>
            Nome
            <input required value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} />
          </label>
          <label>
            E-mail
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} />
          </label>
          <label>
            Senha
            <input
              required
              minLength={6}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={inputStyle}
            />
          </label>
          {error ? <p style={{ color: "var(--qi-danger)" }}>{error}</p> : null}
          <Button type="submit">Criar conta</Button>
        </form>
        <p style={{ marginTop: 12 }}>
          Já tem conta? <Link to="/login">Entrar</Link>
        </p>
      </Card>
    </Page>
  );
}

const inputStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  marginTop: 6,
  minHeight: 44,
  borderRadius: 10,
  border: "1px solid rgba(196,165,116,0.35)",
  background: "#0E1412",
  color: "var(--qi-paper)",
  padding: "0.55rem 0.75rem",
};
