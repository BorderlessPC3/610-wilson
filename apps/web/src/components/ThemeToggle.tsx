import { useTheme } from "../services/theme";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
      title="Alternar tema"
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        toggleTheme({
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        });
      }}
      style={{
        width: 44,
        height: 44,
        borderRadius: 999,
        border: "1px solid var(--qi-border)",
        background: "var(--qi-surface)",
        color: "var(--qi-ink)",
        cursor: "pointer",
        display: "grid",
        placeItems: "center",
        fontSize: "1.1rem",
      }}
    >
      {theme === "dark" ? "☀" : "☾"}
    </button>
  );
}
