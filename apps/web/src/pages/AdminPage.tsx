import { categoriesSeed, featureFlags, productsSimulated, scoringConfig } from "@qi/config";
import { AiDevNotice, Card, Page } from "../components/ui";

export function AdminPage() {
  return (
    <Page title="Administração">
      <AiDevNotice />
      <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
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
        <Card>
          <h2 style={{ fontSize: "1.15rem" }}>IA / Perguntas</h2>
          <p>
            Geração por lote, revisão e publicação ficam nas Cloud Functions. Flag aiGenerationEnabled
            = {String(featureFlags.aiGenerationEnabled)}.
          </p>
        </Card>
      </div>
    </Page>
  );
}
