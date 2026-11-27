import { productsSimulated } from "@qi/config";
import { useAuth } from "../services/auth";
import { Card, Page } from "../components/ui";

export function SubscriptionPage() {
  const { entitlement } = useAuth();
  return (
    <Page title="Assinatura">
      <Card>
        <p>Status: {entitlement.premium ? "Premium ativo" : "Free"}</p>
        <p>Fonte: {entitlement.source}</p>
        <p>
          Planos simulados: mensal R${" "}
          {(productsSimulated.premiumMonthly.priceCents / 100).toFixed(2)} · anual R${" "}
          {(productsSimulated.premiumYearly.priceCents / 100).toFixed(2)}
        </p>
        <p>
          Cancelamento, reembolso e renovação serão processados pelo provedor real quando integrado.
          O mock permite testar estados no emulador.
        </p>
      </Card>
    </Page>
  );
}
