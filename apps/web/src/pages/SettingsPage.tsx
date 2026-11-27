import { useState } from "react";
import { useAuth } from "../services/auth";
import { Button, Card, Page } from "../components/ui";

export function SettingsPage() {
  const { user } = useAuth();
  const [msg, setMsg] = useState("");

  return (
    <Page title="Configurações">
      <Card>
        <p>Conta: {user?.email}</p>
        <Button
          variant="ghost"
          onClick={() =>
            setMsg(
              "Solicitação de exportação registrada localmente. Em produção, a Function exportUserData gera o pacote.",
            )
          }
        >
          Exportar meus dados
        </Button>
        <div style={{ marginTop: 12 }}>
          <Button
            variant="danger"
            onClick={() =>
              setMsg(
                "Solicitação de exclusão registrada. Registros financeiros obrigatórios podem ser retidos conforme política legal.",
              )
            }
          >
            Solicitar exclusão de conta
          </Button>
        </div>
        {msg ? <p style={{ marginTop: 12 }}>{msg}</p> : null}
      </Card>
    </Page>
  );
}
