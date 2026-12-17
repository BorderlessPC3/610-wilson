import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "../components/AppShell";
import { useAuth } from "../services/auth";
import { LandingPage } from "../pages/LandingPage";
import { CategoriesPage } from "../pages/CategoriesPage";
import { FaqPage } from "../pages/FaqPage";
import { LoginPage } from "../pages/LoginPage";
import { RegisterPage } from "../pages/RegisterPage";
import { ResetPasswordPage } from "../pages/ResetPasswordPage";
import { PrivacyPage } from "../pages/PrivacyPage";
import { TermsPage } from "../pages/TermsPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { OnboardingPage } from "../pages/OnboardingPage";
import { DashboardPage } from "../pages/DashboardPage";
import { QuizSetupPage } from "../pages/QuizSetupPage";
import { QuizPlayPage } from "../pages/QuizPlayPage";
import { QuizCompletePage } from "../pages/QuizCompletePage";
import { PaywallPage } from "../pages/PaywallPage";
import { CheckoutPage } from "../pages/CheckoutPage";
import { ReportPage } from "../pages/ReportPage";
import { AtlasPage } from "../pages/AtlasPage";
import { HistoryPage } from "../pages/HistoryPage";
import { AchievementsPage } from "../pages/AchievementsPage";
import { SettingsPage } from "../pages/SettingsPage";
import { SubscriptionPage } from "../pages/SubscriptionPage";
import { AdminPage } from "../pages/AdminPage";
import { VipPage } from "../pages/VipPage";
import { VipCreditPage } from "../pages/VipCreditPage";

function Private({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <p style={{ padding: 24 }}>Carregando…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AdminOnly({ children }: { children: React.ReactNode }) {
  const { isAdmin, loading } = useAuth();
  if (loading) return <p style={{ padding: 24 }}>Carregando…</p>;
  if (!isAdmin) return <Navigate to="/app" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/como-funciona" element={<Navigate to="/" replace />} />
        <Route path="/categorias" element={<CategoriesPage />} />
        <Route path="/vip" element={<VipPage />} />
        <Route path="/vip/credito" element={<VipCreditPage />} />
        <Route path="/planos" element={<Navigate to="/" replace />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cadastro" element={<RegisterPage />} />
        <Route path="/recuperar-senha" element={<ResetPasswordPage />} />
        <Route path="/privacidade" element={<PrivacyPage />} />
        <Route path="/termos" element={<TermsPage />} />

        {/* Quiz público: sem conta e sem pagamento até o fim */}
        <Route path="/quiz/setup" element={<QuizSetupPage />} />
        <Route path="/quiz/:sessionId" element={<QuizPlayPage />} />
        <Route path="/quiz/:sessionId/conclusao" element={<QuizCompletePage />} />
        <Route path="/quiz/:sessionId/checkout" element={<CheckoutPage />} />
        <Route path="/quiz/:sessionId/relatorio" element={<ReportPage />} />
        <Route path="/quiz/:sessionId/paywall" element={<PaywallPage />} />

        {/* aliases legados /app/quiz → público */}
        <Route path="/app/quiz/setup" element={<QuizSetupPage />} />
        <Route path="/app/quiz/:sessionId" element={<QuizPlayPage />} />
        <Route path="/app/quiz/:sessionId/conclusao" element={<QuizCompletePage />} />
        <Route path="/app/quiz/:sessionId/paywall" element={<PaywallPage />} />
        <Route path="/app/checkout/:sessionId" element={<CheckoutPage />} />
        <Route path="/app/relatorio/:sessionId" element={<ReportPage />} />

        <Route path="/app/onboarding" element={<Private><OnboardingPage /></Private>} />
        <Route path="/app" element={<Private><DashboardPage /></Private>} />
        <Route path="/app/mapa" element={<Private><AtlasPage /></Private>} />
        <Route path="/app/historico" element={<Private><HistoryPage /></Private>} />
        <Route path="/app/conquistas" element={<Private><AchievementsPage /></Private>} />
        <Route path="/app/configuracoes" element={<Private><SettingsPage /></Private>} />
        <Route path="/app/assinatura" element={<Private><SubscriptionPage /></Private>} />
        <Route path="/admin/*" element={<Private><AdminOnly><AdminPage /></AdminOnly></Private>} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppShell>
  );
}
