import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { categoriesSeed, vipConfig } from "@qi/config";
import { ALL_THEMES_ID, createSession } from "../services/quizSession";
import { useAuth } from "../services/auth";
import { checkUnlockPix, createVipBet } from "../services/payments";
import { useVipAccess } from "../services/vipAccess";
import { Button, Card, Page } from "../components/ui";

type Step = "amount" | "category" | "pix";

const CATEGORY_OPTIONS = [
  { id: ALL_THEMES_ID, name: "Todos os temas" },
  ...categoriesSeed.map((c) => ({ id: c.id as string, name: c.name as string })),
];

function money(n: number) {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function VipPage() {
  const { user } = useAuth();
  const { accepted, balance, ready } = useVipAccess();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const presetCategory = params.get("category") ?? "";
  const [step, setStep] = useState<Step>("amount");
  const [amountRaw, setAmountRaw] = useState(String(vipConfig.minBetReais));
  const [cpf, setCpf] = useState("");
  const [categoryId, setCategoryId] = useState(
    CATEGORY_OPTIONS.some((c) => c.id === presetCategory) ? presetCategory : "",
  );
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [amountLocked, setAmountLocked] = useState<number>(vipConfig.minBetReais);
  const [categoryLocked, setCategoryLocked] = useState("");
  const [pixImage, setPixImage] = useState<string | null>(null);
  const [pixPayload, setPixPayload] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [opening, setOpening] = useState(false);
  const started = useRef(false);

  const amount = Math.round(Number(amountRaw.replace(",", ".")));
  const amountOk =
    Number.isFinite(amount) && amount >= vipConfig.minBetReais && amount <= vipConfig.maxBetReais;
  const cpfOk = cpf.replace(/\D/g, "").length >= 11;

  useEffect(() => {
    if (!orderId || !categoryLocked) return;
    let cancelled = false;
    const tick = async () => {
      try {
        const st = await checkUnlockPix(orderId);
        if (cancelled || !st.paid || !user || started.current) return;
        started.current = true;
        setOpening(true);
        // Aposta valendo dinheiro: sem perguntas facilitadas.
        const session = await createSession(user.uid, categoryLocked, {
          vipBet: { orderId, amountReais: amountLocked },
        });
        nav(`/quiz/${session.id}`);
      } catch (err) {
        started.current = false;
        setOpening(false);
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Falha ao abrir o quiz da aposta");
        }
      }
    };
    const id = window.setInterval(() => void tick(), 3500);
    void tick();
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [orderId, categoryLocked, user, nav, amountLocked]);

  async function startBet() {
    if (!amountOk || !categoryId) return;
    setError("");
    setPaying(true);
    try {
      const result = await createVipBet({ amountReais: amount, cpf, categoryId });
      setAmountLocked(result.amountReais);
      setCategoryLocked(categoryId);
      setOrderId(result.orderId);
      setPixImage(result.pixQrCodeImage ?? null);
      setPixPayload(result.pixPayload ?? null);
      setStep("pix");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Não foi possível criar a aposta";
      setError(msg.replace(/^Firebase:\s*/i, ""));
    } finally {
      setPaying(false);
    }
  }

  const categoryName = CATEGORY_OPTIONS.find((c) => c.id === categoryLocked || c.id === categoryId)?.name;

  return (
    <Page title="Área VIP">
      <Card style={{ maxWidth: 560, margin: "0 auto" }}>
        <p className="qi-vip-kicker">Benefício exclusivo</p>
        <p className="qi-serif" style={{ fontSize: "1.2rem" }}>
          Aposte de R$ {vipConfig.minBetReais} a R$ {vipConfig.maxBetReais} na categoria que você escolher.
        </p>
        <ul className="qi-vip-table">
          <li>8 acertos: 3 vezes o valor</li>
          <li>9 acertos: 5 vezes o valor</li>
          <li>10 ou mais: 10 vezes o valor</li>
          <li>Abaixo de 8: a aposta não volta</li>
        </ul>

        {!user ? (
          <p>
            <Link to="/login?next=/vip">Entre</Link> ou <Link to="/cadastro?next=/vip">crie uma conta</Link> para
            acessar a Área VIP.
          </p>
        ) : null}

        {user && ready && !accepted ? (
          <p>
            A Área VIP abre sozinha quando você fecha 8 ou mais acertos no quiz inicial de R$ 7,90.{" "}
            <Link to="/categorias">Jogar o quiz inicial</Link>
          </p>
        ) : null}

        {user && accepted ? (
          <div className="qi-vip-balance">
            <span>Saldo VIP</span>
            <strong>{money(balance)}</strong>
            <Link to="/vip/credito">Ver crédito e sacar</Link>
          </div>
        ) : null}

        {user && accepted && step === "amount" ? (
          <>
            <label className="qi-amount-field" htmlFor="qi-vip-amount">
              <span>Valor da aposta (R$)</span>
              <input
                id="qi-vip-amount"
                type="number"
                min={vipConfig.minBetReais}
                max={vipConfig.maxBetReais}
                step={1}
                value={amountRaw}
                onChange={(e) => setAmountRaw(e.target.value)}
              />
            </label>
            <label className="qi-amount-field" htmlFor="qi-vip-cpf">
              <span>CPF</span>
              <input
                id="qi-vip-cpf"
                value={cpf}
                inputMode="numeric"
                placeholder="000.000.000-00"
                onChange={(e) => setCpf(e.target.value)}
              />
            </label>
            {!amountOk ? (
              <p style={{ color: "var(--qi-danger)" }}>
                Informe um valor entre {vipConfig.minBetReais} e {vipConfig.maxBetReais}.
              </p>
            ) : null}
            <Button
              variant="coral"
              disabled={!amountOk || !cpfOk}
              onClick={() => setStep("category")}
              style={{ width: "100%", minHeight: 52 }}
            >
              Escolher a categoria da aposta
            </Button>
          </>
        ) : null}

        {user && accepted && step === "category" ? (
          <>
            <p className="qi-serif" style={{ fontSize: "1.1rem", marginBottom: 0 }}>
              Em qual categoria você quer apostar {money(amountOk ? amount : vipConfig.minBetReais)}?
            </p>
            <div className="qi-vip-cats">
              {CATEGORY_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`qi-vip-cat${categoryId === c.id ? " is-active" : ""}`}
                  onClick={() => setCategoryId(c.id)}
                >
                  {c.name}
                </button>
              ))}
            </div>
            {error ? <p style={{ color: "var(--qi-danger)" }}>{error}</p> : null}
            <div style={{ display: "grid", gap: 8 }}>
              <Button
                variant="coral"
                disabled={paying || !categoryId}
                onClick={() => void startBet()}
                style={{ width: "100%", minHeight: 52 }}
              >
                {paying ? "Gerando Pix…" : `Pagar ${money(amountOk ? amount : vipConfig.minBetReais)} no Pix`}
              </Button>
              <Button variant="ghost" disabled={paying} onClick={() => setStep("amount")}>
                Voltar
              </Button>
            </div>
          </>
        ) : null}

        {orderId && step === "pix" ? (
          <div style={{ display: "grid", gap: 12, justifyItems: "center", textAlign: "center" }}>
            <p>
              Pague o Pix de {money(amountLocked)} para apostar em <strong>{categoryName}</strong>. O quiz abre
              assim que o pagamento confirmar.
            </p>
            {pixImage ? (
              <img
                alt="QR Code Pix da aposta"
                src={`data:image/png;base64,${pixImage}`}
                width={220}
                height={220}
                style={{ background: "#fff", borderRadius: 12, padding: 8 }}
              />
            ) : null}
            {pixPayload ? (
              <>
                <textarea readOnly value={pixPayload} rows={4} style={{ width: "100%" }} />
                <Button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(pixPayload).then(() => setCopied(true));
                  }}
                >
                  {copied ? "Copiado" : "Copiar código Pix"}
                </Button>
              </>
            ) : null}
            {opening ? <p style={{ color: "var(--qi-accent)" }}>Pagamento confirmado. Gerando suas perguntas…</p> : null}
            {error ? <p style={{ color: "var(--qi-danger)" }}>{error}</p> : null}
          </div>
        ) : null}
      </Card>
    </Page>
  );
}
