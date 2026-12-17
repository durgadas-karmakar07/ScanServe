import { Navigate, Route, Routes } from 'react-router';
import RequireAuth from './components/RequireAuth.jsx';
import AdminPage from './features/owner/admin/AdminPage.jsx';
import NotFoundPage from './features/common/NotFoundPage.jsx';
import MenuPage from './features/customer/MenuPage.jsx';
import OrderStatusPage from './features/customer/OrderStatusPage.jsx';
import HealthPage from './features/health/HealthPage.jsx';
import KitchenPage from './features/kitchen/KitchenPage.jsx';
import PricingPage from './features/legal/PricingPage.jsx';
import PrivacyPage from './features/legal/PrivacyPage.jsx';
import RefundPage from './features/legal/RefundPage.jsx';
import TermsPage from './features/legal/TermsPage.jsx';
import LandingPage from './features/landing/LandingPage.jsx';
import LoginPage from './features/owner/LoginPage.jsx';
import MenuEditor from './features/owner/menu/MenuEditor.jsx';
import OverviewPage from './features/owner/OverviewPage.jsx';
import OwnerLayout from './features/owner/OwnerLayout.jsx';
import PlanPage from './features/owner/plan/PlanPage.jsx';
import QrPoster from './features/owner/QrPoster.jsx';
import ForgotPasswordPage from './features/owner/ForgotPasswordPage.jsx';
import RegisterPage from './features/owner/RegisterPage.jsx';
import SettingsPage from './features/owner/SettingsPage.jsx';
import UnpaidPage from './features/owner/UnpaidPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/health" element={<HealthPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/pricing" element={<PricingPage />} />
      <Route path="/refund-policy" element={<RefundPage />} />
      <Route path="/m/:slug" element={<MenuPage />} />
      <Route path="/m/:slug/order/:orderId" element={<OrderStatusPage />} />
      <Route path="/owner/login" element={<LoginPage />} />
      <Route path="/owner/register" element={<RegisterPage />} />
      <Route path="/owner/forgot-password" element={<ForgotPasswordPage />} />
      <Route element={<RequireAuth />}>
        <Route path="/kitchen" element={<KitchenPage />} />
        <Route path="/owner" element={<OwnerLayout />}>
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<OverviewPage />} />
          <Route path="menu" element={<MenuEditor />} />
          <Route path="unpaid" element={<UnpaidPage />} />
          <Route path="qr" element={<QrPoster />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="plan" element={<PlanPage />} />
          <Route path="admin" element={<AdminPage />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
