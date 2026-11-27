import { Page, Card } from "../components/ui";

export function HowItWorksPage() {
  const steps = [
    "Crie sua conta",
    "Escolha uma categoria",
    "Responda 10 perguntas específicas",
    "Complete 5 perguntas bônus",
    "Receba a confirmação de conclusão",
    "Desbloqueie o relatório com pagamento (ou Premium)",
    "Acompanhe seu atlas de conhecimento",
  ];
  return (
    <Page title="Como funciona">
      <Card>
        <p>
          Antes de iniciar: os relatórios detalhados (gabarito, explicações, progresso percentual e
          recomendações) são recursos pagos. Durante o quiz você não recebe feedback de acerto ou
          erro.
        </p>
        <ol>
          {steps.map((s) => (
            <li key={s} style={{ marginBottom: 8 }}>
              {s}
            </li>
          ))}
        </ol>
      </Card>
    </Page>
  );
}
