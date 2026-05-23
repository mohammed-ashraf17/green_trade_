import React, { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { LanguageProvider } from "./context/LanguageContext";

// Eager load auth pages
import LandingPage    from "./pages/home/LandingPage";
import SignInPage     from "./pages/auth/SignInPage";
import SignUpPage     from "./pages/auth/SignUpPage";
import ConfirmEmailPage from "./pages/auth/ConfirmEmailPage";
import ForgetPwdPage  from "./pages/auth/ForgetPwdPage";
import VerifyCodePage from "./pages/auth/VerifyCodePage";
import ResetPwdPage   from "./pages/auth/ResetPwdPage";
import CongratsPage   from "./pages/auth/CongratsPage";
import DashLayout     from "./pages/dashboard/DashLayout";

// Lazy load heavy pages
const AdminDashboard      = lazy(() => import("./pages/admin/AdminDashboard"));
const UsersPage           = lazy(() => import("./pages/admin/UsersPage"));
const OrdersAdminPage     = lazy(() => import("./pages/admin/OrdersAdminPage"));
const PaymentsPage        = lazy(() => import("./pages/admin/PaymentsPage"));
const AdminMarketPage     = lazy(() => import("./pages/admin/AdminMarketPage"));
const FarmerMarketManagement = lazy(() => import("./pages/admin/FarmerMarketManagement"));
const AdminComplaintsPage = lazy(() => import("./pages/admin/AdminComplaintsPage"));
const AdminUsageAnalyticsPage = lazy(() => import("./pages/admin/AdminUsageAnalyticsPage"));
const AdminAnalyticsPage      = lazy(() => import("./pages/admin/AdminAnalyticsPage"));
const FarmerDash          = lazy(() => import("./pages/dashboard/FarmerDash"));
const TraderDash          = lazy(() => import("./pages/dashboard/TraderDash"));
const ProfilePage         = lazy(() => import("./pages/dashboard/ProfilePage"));
const MarketplacePage     = lazy(() => import("./pages/marketplace/MarketplacePage"));
const OfficialMarketPage  = lazy(() => import("./pages/marketplace/OfficialMarketPage"));
const CropDetailPage      = lazy(() => import("./pages/marketplace/CropDetailPage"));
const ChatPage            = lazy(() => import("./pages/chat/ChatPage"));
const OrdersPage          = lazy(() => import("./pages/dashboard/OrdersPage"));
const AnalyticsPage       = lazy(() => import("./pages/dashboard/AnalyticsPage"));
const NotificationsPage   = lazy(() => import("./pages/dashboard/NotificationsPage"));
const ComplaintsPage      = lazy(() => import("./pages/dashboard/ComplaintsPage"));
const GreenTradeAI        = lazy(() => import("./pages/dashboard/GreenTradeAI"));
const MyCropsPage         = lazy(() => import("./pages/dashboard/MyCropsPage"));

const Loader = () => <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100vh", color:"var(--accent)" }}>Loading…</div>;

function Guest({ children }) {
  const { isAuth, ready } = useAuth();
  if (!ready) return <Loader />;
  return isAuth ? <Navigate to="/dashboard" replace /> : children;
}

function Protected({ children, roles }) {
  const { user, isAuth, ready } = useAuth();
  if (!ready) return <Loader />;
  if (!isAuth) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user?.role)) return <Navigate to="/dashboard" replace />;
  return children;
}

function RoleHome() {
  const { user } = useAuth();
  if (user?.role === "admin")  return <Navigate to="/dashboard/admin" replace />;
  if (user?.role === "farmer") return <Navigate to="/dashboard/farmer" replace />;
  return <Navigate to="/dashboard/trader" replace />;
}

function AppRoutes() {
  return (
    <Suspense fallback={<Loader />}>
      <Routes>
        <Route path="/"                element={<LandingPage />} />
        <Route path="/login"           element={<Guest><SignInPage /></Guest>} />
        <Route path="/register"        element={<Guest><SignUpPage /></Guest>} />
        <Route path="/confirm-email"   element={<ConfirmEmailPage />} />
        <Route path="/forget-password" element={<Guest><ForgetPwdPage /></Guest>} />
        <Route path="/verify-code"     element={<VerifyCodePage />} />
        <Route path="/reset-password"  element={<ResetPwdPage />} />
        <Route path="/congratulations" element={<CongratsPage />} />

        <Route path="/dashboard" element={<Protected><DashLayout /></Protected>}>
          <Route index element={<RoleHome />} />
          <Route path="profile"        element={<ProfilePage />} />
          <Route path="notifications"  element={<NotificationsPage />} />
          <Route path="orders"         element={<OrdersPage />} />
          <Route path="analytics"      element={<AnalyticsPage />} />
          <Route path="chat"           element={<ChatPage />} />
          <Route path="ai"             element={<Protected roles={["farmer","trader"]}><GreenTradeAI /></Protected>} />
          <Route path="marketplace"    element={<MarketplacePage />} />
          <Route path="marketplace/:id" element={<CropDetailPage />} />
          <Route path="official-market" element={<OfficialMarketPage />} />

          {/* Admin */}
          <Route path="admin"              element={<Protected roles={["admin"]}><AdminDashboard /></Protected>} />
          <Route path="admin/users"        element={<Protected roles={["admin"]}><UsersPage /></Protected>} />
          <Route path="admin/orders"       element={<Protected roles={["admin"]}><OrdersAdminPage /></Protected>} />
          <Route path="admin/payments"     element={<Protected roles={["admin"]}><PaymentsPage /></Protected>} />
          <Route path="admin/marketplace"  element={<Protected roles={["admin"]}><AdminMarketPage /></Protected>} />
          <Route path="admin/farmer-market" element={<Protected roles={["admin"]}><FarmerMarketManagement /></Protected>} />
          <Route path="admin/complaints"   element={<Protected roles={["admin"]}><AdminComplaintsPage /></Protected>} />
          <Route path="admin/usage-analytics" element={<Protected roles={["admin"]}><AdminUsageAnalyticsPage /></Protected>} />
          <Route path="admin/analytics"       element={<Protected roles={["admin"]}><AdminAnalyticsPage /></Protected>} />

          {/* Role dashboards */}
          <Route path="farmer" element={<Protected roles={["farmer"]}><FarmerDash /></Protected>} />
          <Route path="my-crops" element={<Protected roles={["farmer"]}><MyCropsPage /></Protected>} />
          <Route path="trader" element={<Protected roles={["trader"]}><TraderDash /></Protected>} />
          <Route path="complaints" element={<Protected roles={["farmer","trader"]}><ComplaintsPage /></Protected>} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
}
