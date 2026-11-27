import { Page, Card } from "../components/ui";

export function FaqPage() {
  return (
    <Page title="FAQ">
      <Card>
        <h3>Os relatórios são pagos?</h3>
        <p>Sim. Relatórios detalhados exigem compra avulsa ou assinatura Premium.</p>
        <h3>A IA gera perguntas agora?</h3>
        <p>Ainda em desenvolvimento. Usamos um banco editorial-demo para testes.</p>
        <h3>Há percentis de ranking?</h3>
        <p>Não inventamos comparações populacionais sem metodologia e dados reais.</p>
      </Card>
    </Page>
  );
}
