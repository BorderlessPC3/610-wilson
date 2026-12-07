import { FormEvent, useState } from "react";
import { useAuth } from "../services/auth";
import { Button, Card, Page } from "../components/ui";

export function ResetPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await resetPassword(email);
      setMsg("Se o e-mail existir, enviaremos instruções de recuperação.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha");
    }
  }

  return (
    <Page title="Recuperar senha">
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
          {msg ? <p>{msg}</p> : null}
          {error ? <p style={{ color: "var(--qi-danger)" }}>{error}</p> : null}
          <Button type="submit">Enviar</Button>
        </form>
      </Card>
    </Page>
  );
}
