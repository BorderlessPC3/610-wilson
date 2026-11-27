import { Link } from "react-router-dom";
import { Page } from "../components/ui";

export function NotFoundPage() {
  return (
    <Page title="Página não encontrada">
      <p>
        <Link to="/">Voltar à home</Link>
      </p>
    </Page>
  );
}
