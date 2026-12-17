import { Button } from "./ui";

type Props = {
  open: boolean;
  onClose: () => void;
  onGo: () => void;
};

/** Parabéns de 8+ acertos: o VIP já foi liberado, aparece uma única vez. */
export function VipInviteModal({ open, onClose, onGo }: Props) {
  if (!open) return null;
  return (
    <div className="qi-modal-backdrop" role="presentation">
      <div className="qi-vip-modal" role="dialog" aria-modal="true" aria-labelledby="qi-vip-title">
        <p className="qi-vip-kicker">Parabéns, Área VIP liberada</p>
        <h2 id="qi-vip-title" className="qi-display">
          Agora você pode ganhar dinheiro com seu conhecimento
        </h2>
        <p className="qi-serif qi-vip-lead">
          Você acertou 8 ou mais e conquistou o benefício exclusivo. Acesse a Área VIP e aposte o que
          sabe.
        </p>
        <p className="qi-vip-rules">
          Aposte de R$ 20 a R$ 120. 8 acertos triplicam. 9 acertos pagam 5 vezes. 10 ou mais pagam 10
          vezes. O prêmio entra no seu saldo e você saca por Pix.
        </p>
        <div className="qi-vip-actions">
          <Button variant="coral" onClick={onGo} style={{ minHeight: 52 }}>
            Acessar a Área VIP
          </Button>
          <button type="button" className="qi-text-btn" onClick={onClose}>
            Ver meu relatório
          </button>
        </div>
      </div>
    </div>
  );
}
