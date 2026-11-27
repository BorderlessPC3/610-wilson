import React from "react";

export function Button(
  props: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "ghost" | "danger";
  },
) {
  const { variant = "primary", style, ...rest } = props;
  const base: React.CSSProperties = {
    minHeight: 44,
    padding: "0.7rem 1.1rem",
    borderRadius: 999,
    border: variant === "ghost" ? "1px solid rgba(196,165,116,0.45)" : "none",
    background:
      variant === "primary"
        ? "linear-gradient(135deg, #C4A574, #8A7350)"
        : variant === "danger"
          ? "#C45C5C"
          : "transparent",
    color: variant === "primary" ? "#0E1412" : "var(--qi-paper)",
    fontWeight: 700,
    cursor: rest.disabled ? "not-allowed" : "pointer",
    opacity: rest.disabled ? 0.55 : 1,
  };
  return <button {...rest} style={{ ...base, ...style }} />;
}

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <div
      style={{
        background: "rgba(22,29,26,0.92)",
        border: "1px solid rgba(196,165,116,0.18)",
        borderRadius: "var(--qi-radius)",
        padding: "1.25rem",
        boxShadow: "0 12px 40px rgba(0,0,0,0.28)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function DemoBanner() {
  return (
    <div
      role="status"
      style={{
        background: "rgba(196,165,116,0.15)",
        borderBottom: "1px solid rgba(196,165,116,0.3)",
        padding: "0.55rem 1rem",
        textAlign: "center",
        fontSize: "0.92rem",
      }}
    >
      Ambiente de demonstração. Preços e pagamentos são simulados. A geração automática de
      perguntas por IA ainda está em desenvolvimento.
    </div>
  );
}

export function AiDevNotice() {
  return (
    <Card style={{ borderColor: "rgba(125,155,138,0.4)" }}>
      <strong>IA em desenvolvimento.</strong>
      <p style={{ marginTop: 8, marginBottom: 0 }}>
        A geração automática de perguntas por inteligência artificial ainda não está disponível
        neste ambiente. O banco editorial-demo permite testar toda a jornada do quiz.
      </p>
    </Card>
  );
}

export function Page({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <main style={{ width: "min(1100px, calc(100% - 2rem))", margin: "0 auto", padding: "1.5rem 0 3rem" }}>
      {title ? <h1>{title}</h1> : null}
      {children}
    </main>
  );
}
