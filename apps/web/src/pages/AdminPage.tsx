import { useEffect, useState } from "react";
import { categoriesSeed, featureFlags, productsSimulated, scoringConfig } from "@qi/config";
import { AiDevNotice, Button, Card, Page } from "../components/ui";

const AI_URL = (import.meta.env.VITE_AI_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

export function AdminPage() {
  const [categoryId, setCategoryId] = useState("history");
  const [count, setCount] = useState(5);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("qi.aiAdminToken");
      if (saved) setToken(saved);
    } catch {
      /* ignore */
    }
  }, []);

  async function generate() {
    setError("");
    setResult("");
    if (!AI_URL) {
      setError("VITE_AI_API_URL não configurada.");
      return;
    }
    if (!token.trim()) {
      setError("Informe o AI_ADMIN_TOKEN (não fica gravado no front build).");
      return;
    }
    setBusy(true);
    try {
      sessionStorage.setItem("qi.aiAdminToken", token.trim());
      const res = await fetch(`${AI_URL}/api/generate-questions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Token": token.trim(),
        },
        body: JSON.stringify({ categoryId, count }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || data.error || `HTTP ${res.status}`);
      }
      setResult(JSON.stringify(data, null, 2));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page title="Administração">
      <AiDevNotice />
      <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
        <Card>
          <h2 style={{ fontSize: "1.15rem" }}>Gerar perguntas (Vercel + OpenAI)</h2>
          <p>
            Sem Blaze no Firebase: a IA roda em{" "}
            <a href={AI_URL || "https://quiz-intelligence-ai.vercel.app"} target="_blank" rel="noreferrer">
              {AI_URL || "quiz-intelligence-ai.vercel.app"}
            </a>
            . Flag aiGenerationEnabled = {String(featureFlags.aiGenerationEnabled)}.
          </p>
          <div style={{ display: "grid", gap: 10, maxWidth: 520 }}>
            <label>
              AI_ADMIN_TOKEN
              <input
                className="qi-field"
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Cole o token admin (só nesta sessão)"
                autoComplete="off"
              />
            </label>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end" }}>
              <label>
                Categoria
                <select
                  className="qi-field"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  style={{ marginTop: 6, minWidth: 180 }}
                >
                  {categoriesSeed.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Qtd
                <input
                  className="qi-field"
                  type="number"
                  min={1}
                  max={20}
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value) || 5)}
                  style={{ marginTop: 6, width: 90 }}
                />
              </label>
              <Button type="button" disabled={busy} onClick={() => void generate()}>
                {busy ? "Gerando…" : "Gerar lote"}
              </Button>
            </div>
          </div>
          {error ? <p style={{ color: "var(--qi-danger)", marginTop: 12 }}>{error}</p> : null}
          {result ? (
            <pre style={{ whiteSpace: "pre-wrap", marginTop: 12, maxHeight: 420, overflow: "auto" }}>
              {result}
            </pre>
          ) : null}
          <p style={{ marginTop: 12, marginBottom: 0, fontSize: "0.9rem" }}>
            CLI local:{" "}
            <code>npx tsx scripts/generate-ai-batch.ts {categoryId} {count}</code>
          </p>
        </Card>
        <Card>
          <h2 style={{ fontSize: "1.15rem" }}>Categorias</h2>
          <p>{categoriesSeed.length} categorias ativas no seed.</p>
        </Card>
        <Card>
          <h2 style={{ fontSize: "1.15rem" }}>Pontuação</h2>
          <pre style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(scoringConfig, null, 2)}</pre>
        </Card>
        <Card>
          <h2 style={{ fontSize: "1.15rem" }}>Produtos (simulados)</h2>
          <pre style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(productsSimulated, null, 2)}</pre>
        </Card>
        <Card>
          <h2 style={{ fontSize: "1.15rem" }}>Feature flags</h2>
          <pre style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(featureFlags, null, 2)}</pre>
        </Card>
      </div>
    </Page>
  );
}
