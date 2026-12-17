import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "./ui";
import {
  setPendingUnlockAmountReais,
  setPendingUnlockSession,
} from "../services/localEntitlements";
import { formatUnlockAmountBRL, unlockAmountReais } from "../services/reportPricing";
import { useAuth } from "../services/auth";

const TEASERS = [
  {
    src: "/teasers/teaser-report.jpg",
    title: "Seu relatório individual",
    blurb: "Pontuação, acertos e explicações de cada pergunta.",
  },
  {
    src: "/teasers/teaser-atlas.jpg",
    title: "Mapa do seu atlas",
    blurb: "Visualize onde você brilhou nesta constelação de saberes.",
  },
  {
    src: "/teasers/teaser-insights.jpg",
    title: "Insights personalizados",
    blurb: "Recomendações de estudo com base no que você respondeu.",
  },
];

type Props = {
  sessionId: string;
  open: boolean;
  onClose: () => void;
};

export function UnlockResultModal({ sessionId, open, onClose }: Props) {
  const { user } = useAuth();
  const [slide, setSlide] = useState(0);
  const priceLabel = formatUnlockAmountBRL(unlockAmountReais());

  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => {
      setSlide((s) => (s + 1) % TEASERS.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [open]);

  if (!open) return null;

  const current = TEASERS[slide]!;
  const checkoutPath = `/quiz/${sessionId}/checkout`;
  const ctaTo = user
    ? checkoutPath
    : `/cadastro?next=${encodeURIComponent(checkoutPath)}`;

  function onCta() {
    const reais = unlockAmountReais();
    setPendingUnlockAmountReais(reais);
    setPendingUnlockSession(sessionId, reais);
  }

  return (
    <div className="qi-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="qi-unlock-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="qi-unlock-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="qi-modal-close" onClick={onClose} aria-label="Fechar">
          ×
        </button>

        <div className="qi-unlock-media">
          {TEASERS.map((t, i) => (
            <img
              key={t.src}
              src={t.src}
              alt=""
              className={`qi-unlock-slide${i === slide ? " is-active" : ""}`}
            />
          ))}
          <div className="qi-unlock-glow" aria-hidden />
        </div>

        <div className="qi-unlock-body">
          <span className="qi-pill">Resultado pronto</span>
          <h2 id="qi-unlock-title" className="qi-display" style={{ fontSize: "1.65rem", marginTop: 10 }}>
            Seu atlas já foi calculado
          </h2>
          <p className="qi-serif" style={{ fontSize: "1.15rem", marginBottom: 8 }}>
            {current.title}
          </p>
          <p style={{ marginBottom: 6 }}>{current.blurb}</p>
          <p style={{ marginBottom: 16 }}>
            Desbloqueie o relatório do primeiro quiz por{" "}
            <strong style={{ color: "var(--qi-coral)", fontSize: "1.25rem" }}>{priceLabel}</strong>
            <span style={{ color: "var(--qi-muted)" }}> · Pix</span>
          </p>

          <div className="qi-unlock-dots" aria-hidden>
            {TEASERS.map((_, i) => (
              <button
                key={i}
                type="button"
                className={i === slide ? "is-active" : ""}
                onClick={() => setSlide(i)}
              />
            ))}
          </div>

          <Link to={ctaTo} onClick={onCta} style={{ textDecoration: "none" }}>
            <Button variant="coral" style={{ width: "100%", minHeight: 52, fontSize: "1.05rem" }}>
              Quero ver meu resultado · {priceLabel}
            </Button>
          </Link>

          {!user ? (
            <p style={{ marginTop: 12, marginBottom: 0, textAlign: "center", fontSize: "0.9rem" }}>
              Na próxima etapa você cria uma conta gratuita para pagar o Pix.
            </p>
          ) : (
            <p style={{ marginTop: 12, marginBottom: 0, textAlign: "center", fontSize: "0.9rem" }}>
              Você já está logado. Vamos ao Pix para desbloquear.
            </p>
          )}

          <button type="button" className="qi-text-btn" onClick={onClose} style={{ marginTop: 10 }}>
            Continuar sem ver o resultado
          </button>
        </div>
      </div>
    </div>
  );
}
