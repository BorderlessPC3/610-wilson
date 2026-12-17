import { collection, onSnapshot, query, where } from "firebase/firestore";
import { FormEvent, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { vipConfig } from "@qi/config";
import { useAuth } from "../services/auth";
import { db } from "../services/firebase";
import { requestWithdraw, type PixKeyType } from "../services/payments";
import { useVipAccess } from "../services/vipAccess";
import { Button, Card, Page } from "../components/ui";

type Withdrawal = {
  id: string;
  amountReais: number;
  status: string;
  pixKeyType: string;
  pixKeyMasked: string;
  createdAtMs: number;
};

const KEY_LABELS: Record<PixKeyType, string> = {
  CPF: "CPF",
  CNPJ: "CNPJ",
  EMAIL: "E-mail",
  PHONE: "Telefone",
  EVP: "Chave aleatória",
};

const STATUS_LABELS: Record<string, string> = {
  REQUESTED: "Solicitado",
  PENDING: "Em processamento",
  BANK_PROCESSING: "Em processamento",
  DONE: "Pago",
  FAILED: "Falhou (valor devolvido)",
  CANCELLED: "Cancelado (valor devolvido)",
};

function money(n: number) {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function VipCreditPage() {
  const { user, loading } = useAuth();
  const { accepted, balance, ready, setBalance } = useVipAccess();
  const [amountRaw, setAmountRaw] = useState("");
  const [keyType, setKeyType] = useState<PixKeyType>("CPF");
  const [pixKey, setPixKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [items, setItems] = useState<Withdrawal[]>([]);

  useEffect(() => {
    if (!user) return;
    // Sem orderBy para não exigir índice composto; ordena no cliente.
    const q = query(collection(db, "withdrawals"), where("userId", "==", user.uid));
    return onSnapshot(q, (snap) => {
      const rows = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          amountReais: Number(data.amountReais ?? 0),
          status: String(data.status ?? "REQUESTED"),
          pixKeyType: String(data.pixKeyType ?? ""),
          pixKeyMasked: String(data.pixKeyMasked ?? ""),
          createdAtMs: data.createdAt?.toMillis?.() ?? 0,
        };
      });
      setItems(rows.sort((a, b) => b.createdAtMs - a.createdAtMs));
    });
  }, [user]);

  if (loading) return <p style={{ padding: 24 }}>Carregando…</p>;
  if (!user) return <Navigate to="/login?next=/vip/credito" replace />;

  const amount = Number(amountRaw.replace(",", "."));
  const amountOk = Number.isFinite(amount) && amount >= vipConfig.minWithdrawReais && amount <= balance;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!amountOk) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const res = await requestWithdraw({ amountReais: amount, pixKeyType: keyType, pixKey });
      setBalance(res.balanceReais);
      setAmountRaw("");
      setPixKey("");
      setNotice("Saque solicitado. O Pix cai na sua chave em instantes.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Não foi possível sacar";
      setError(msg.replace(/^Firebase:\s*/i, ""));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page title="Meu crédito">
      <Card style={{ maxWidth: 560, margin: "0 auto" }}>
        <div className="qi-vip-balance">
          <span>Saldo disponível para saque</span>
          <strong>{money(balance)}</strong>
        </div>

        {ready && !accepted ? (
          <p>
            O crédito é da Área VIP. Feche 8 ou mais acertos no quiz inicial para liberar.{" "}
            <Link to="/categorias">Jogar agora</Link>
          </p>
        ) : null}

        {accepted ? (
          <form onSubmit={(e) => void onSubmit(e)}>
            <label className="qi-amount-field" htmlFor="qi-wd-amount">
              <span>Valor do saque (R$, mínimo {vipConfig.minWithdrawReais})</span>
              <input
                id="qi-wd-amount"
                inputMode="decimal"
                value={amountRaw}
                placeholder={String(vipConfig.minWithdrawReais)}
                onChange={(e) => setAmountRaw(e.target.value)}
              />
            </label>
            <label className="qi-amount-field" htmlFor="qi-wd-type">
              <span>Tipo da chave Pix</span>
              <select
                id="qi-wd-type"
                value={keyType}
                onChange={(e) => setKeyType(e.target.value as PixKeyType)}
              >
                {(Object.keys(KEY_LABELS) as PixKeyType[]).map((k) => (
                  <option key={k} value={k}>
                    {KEY_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>
            <label className="qi-amount-field" htmlFor="qi-wd-key">
              <span>Chave Pix</span>
              <input id="qi-wd-key" value={pixKey} onChange={(e) => setPixKey(e.target.value)} />
            </label>
            {amountRaw && !amountOk ? (
              <p style={{ color: "var(--qi-danger)" }}>
                Informe entre {money(vipConfig.minWithdrawReais)} e {money(balance)}.
              </p>
            ) : null}
            {error ? <p style={{ color: "var(--qi-danger)" }}>{error}</p> : null}
            {notice ? <p style={{ color: "var(--qi-accent)" }}>{notice}</p> : null}
            <Button
              type="submit"
              variant="coral"
              disabled={busy || !amountOk || pixKey.trim().length < 5}
              style={{ width: "100%", minHeight: 52 }}
            >
              {busy ? "Enviando Pix…" : "Sacar por Pix"}
            </Button>
          </form>
        ) : null}

        {items.length > 0 ? (
          <>
            <h2 className="qi-display" style={{ fontSize: "1.15rem", marginTop: 24 }}>
              Saques
            </h2>
            <ul className="qi-withdraw-list">
              {items.map((w) => (
                <li key={w.id}>
                  <span>
                    {money(w.amountReais)} · {w.pixKeyMasked}
                  </span>
                  <strong>{STATUS_LABELS[w.status] ?? w.status}</strong>
                </li>
              ))}
            </ul>
          </>
        ) : null}

        <p style={{ marginTop: 20 }}>
          <Link to="/vip">Voltar para a Área VIP</Link>
        </p>
      </Card>
    </Page>
  );
}
