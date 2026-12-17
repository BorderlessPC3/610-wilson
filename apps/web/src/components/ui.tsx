import React from "react";

export function Button(
  props: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "ghost" | "danger" | "coral";
  },
) {
  const { variant = "primary", style, className, ...rest } = props;
  const palette: Record<string, React.CSSProperties> = {
    primary: {
      background: "linear-gradient(135deg, var(--qi-accent), var(--qi-accent-strong))",
      color: "#04120f",
      border: "none",
    },
    coral: {
      background: "linear-gradient(135deg, var(--qi-coral), #ff916f)",
      color: "#1a0b07",
      border: "none",
    },
    ghost: {
      background: "transparent",
      color: "var(--qi-ink)",
      border: "1px solid var(--qi-border-strong)",
    },
    danger: {
      background: "var(--qi-danger)",
      color: "#fff",
      border: "none",
    },
  };

  return (
    <button
      {...rest}
      className={className}
      style={{
        minHeight: 44,
        padding: "0.7rem 1.15rem",
        borderRadius: 999,
        fontWeight: 700,
        letterSpacing: "-0.01em",
        cursor: rest.disabled ? "not-allowed" : "pointer",
        opacity: rest.disabled ? 0.55 : 1,
        ...palette[variant],
        ...style,
      }}
    />
  );
}

export function Card({
  children,
  style,
  className,
}: {
  children: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
}) {
  return (
    <div
      className={className}
      style={{
        background: "var(--qi-surface)",
        border: "1px solid var(--qi-border)",
        borderRadius: "var(--qi-radius)",
        padding: "1.25rem",
        boxShadow: "var(--qi-shadow)",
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
        background: "var(--qi-accent-soft)",
        borderBottom: "1px solid var(--qi-border)",
        padding: "0.55rem 1rem",
        textAlign: "center",
        fontSize: "0.9rem",
        color: "var(--qi-ink)",
      }}
    >
      Ambiente de demonstração · Pix Asaas em produção · geração por IA ativa
    </div>
  );
}

export function AiDevNotice() {
  return (
    <Card style={{ borderColor: "var(--qi-border-strong)" }}>
      <strong style={{ color: "var(--qi-ink)" }}>IA de perguntas</strong>
      <p style={{ marginTop: 8, marginBottom: 0 }}>
        As perguntas do quiz são geradas na hora pela IA (OpenAI nas Cloud Functions do Firebase). Se
        a geração falhar, o quiz não inicia: não usamos perguntas de demonstração.
      </p>
    </Card>
  );
}

export function Page({
  title,
  children,
  narrow,
  className,
}: {
  title?: string;
  children: React.ReactNode;
  narrow?: boolean;
  className?: string;
}) {
  return (
    <main
      className={`qi-container${className ? ` ${className}` : ""}`}
      style={{
        width: narrow ? "min(760px, calc(100% - 2rem))" : undefined,
        padding: "1.5rem 0 3rem",
      }}
    >
      {title ? <h1 className="qi-display">{title}</h1> : null}
      {children}
    </main>
  );
}
