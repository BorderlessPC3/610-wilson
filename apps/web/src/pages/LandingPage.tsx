import { Link } from "react-router-dom";
import { brand } from "@qi/config";
import { AiDevNotice, Button, Card, Page } from "../components/ui";

export function LandingPage() {
  return (
    <Page>
      <section
        style={{
          display: "grid",
          gap: "1.5rem",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          alignItems: "center",
          minHeight: "70vh",
        }}
      >
        <div>
          <p style={{ color: "var(--qi-copper)", letterSpacing: "0.08em", textTransform: "uppercase", fontSize: "0.85rem" }}>
            Atlas intelectual
          </p>
          <h1 style={{ fontSize: "clamp(2.2rem, 5vw, 3.4rem)", marginBottom: 12 }}>
            {brand.name}
          </h1>
          <p style={{ fontSize: "1.15rem", maxWidth: 520 }}>
            {brand.tagline}. Responda quizzes por categoria, enfrente um desafio bônus e desbloqueie
            relatórios detalhados do seu desempenho. Relatórios individuais são pagos. Sem cobranças
            ocultas.
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 20 }}>
            <Link to="/cadastro">
              <Button>Começar jornada</Button>
            </Link>
            <Link to="/como-funciona">
              <Button variant="ghost">Como funciona</Button>
            </Link>
          </div>
        </div>
        <Card>
          <h2 style={{ fontSize: "1.4rem" }}>Constelação de saberes</h2>
          <p>
            Progressão por categoria, índice de conhecimentos gerais via perguntas bônus e um mapa
            radial do que você já explorou.
          </p>
          <ul>
            <li>18 categorias iniciais</li>
            <li>180 perguntas editoriais para demonstração</li>
            <li>Conta Premium de demonstração disponível</li>
          </ul>
        </Card>
      </section>
      <div style={{ marginTop: 24 }}>
        <AiDevNotice />
      </div>
    </Page>
  );
}
