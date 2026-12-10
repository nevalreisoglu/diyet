import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import Index from "./pages/Index";
import DietitianDashboard from "./pages/DietitianDashboard";
import ClientDetail from "./pages/ClientDetail";
import { useRole } from "./hooks/useRole";
import { Loader2 } from "lucide-react";
import Auth from "./pages/Auth";
import Landing from "./pages/Landing";
import History from "./pages/History";
import Settings from "./pages/Settings";
import Messages from "./pages/Messages";
import Kvkk from "./pages/Kvkk";
import { ConsentGate, ConsentLocked } from "./components/ConsentGate";
import { useConsent } from "./hooks/useConsent";
import { useMyDietitian } from "./hooks/useDietitianLink";
import { ConsentProvider } from "./contexts/ConsentContext";
import { CONSENT_DECLINED_MESSAGE, kvkkVarsFor } from "./content/kvkk";
import { KVKK_CONFIG, KVKK_READY } from "./config/kvkk";
import { toast } from "./hooks/use-toast";
import { useUnreadMessages } from "./hooks/useMessages";
import Install from "./pages/Install";
import MetabolicTwin from "./pages/MetabolicTwin";
import UserManual from "./pages/UserManual";
import NotFound from "./pages/NotFound";
import ResetPassword from "./pages/ResetPassword";
import { BottomNavBar } from "./components/BottomNavBar";
import { TestModeBanner } from "./components/TestModeBanner";
import { PAYMENTS_ENABLED } from "./config/features";
import { IOSInstallBanner } from "./components/IOSInstallBanner";
import { RemindersScheduler } from "./components/RemindersScheduler";
import { useMobileCapacitor } from "./hooks/useMobileCapacitor";
import { useAuth } from "./hooks/useAuth";
import { SubscriptionProvider } from "./contexts/SubscriptionContext";

const queryClient = new QueryClient();

// Telefona kurulmuş uygulamada tanıtım sayfası yerine doğrudan giriş açılır
const isInstalledApp = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

// Oturum yoksa tanıtım sayfası; diyetisyen hesapları ana sayfa yerine danışan paneline gider
function RoleHome() {
  const { isNative } = useMobileCapacitor();
  const { user, loading } = useAuth();
  const { role, loading: roleLoading } = useRole(user?.id);
  if (!user && !loading) return isNative || isInstalledApp() ? <Navigate to="/auth" replace /> : <Landing />;
  if (loading || roleLoading || role === null) {
    return (
      <div className="min-h-screen bg-background gradient-hero flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  if (user && role === 'dietitian') return <Navigate to="/dietitian" replace />;
  return <Index />;
}

function AppContent() {
  useMobileCapacitor();
  const { user, signOut } = useAuth();
  const { role, isDietitian } = useRole(user?.id);
  const location = useLocation();
  const consent = useConsent(user?.id, role);
  const { dietitian } = useMyDietitian(user?.id);
  // Geçerli rıza yokken mesaj tablosu da sorgulanmaz
  const unread = useUnreadMessages(consent.status === 'ok' && (!KVKK_READY || role !== null) ? user?.id : undefined);

  // Auth sayfasında ve 404'te bottom nav gösterme
  const hideBottomNav = location.pathname === '/auth' || location.pathname === '/install' || location.pathname === '/reset-password' || location.pathname === '/kvkk';

  // KVKK: geçerli açık rızası olmayan danışan hiçbir veri ekranına geçemez. Metin sayfası ve giriş ekranları açık kalır.
  const consentExempt = ['/kvkk', '/auth', '/reset-password'].includes(location.pathname);
  // Hesap türü bilinene kadar da beklenir: danışan, rıza durumu belli olmadan hiçbir ekranı görmez
  if (user && !consentExempt && (consent.status === 'loading' || (KVKK_READY && role === null))) {
    return (
      <div className="min-h-screen bg-background gradient-hero flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  if (user && !consentExempt && consent.status === 'needed') {
    const decline = async () => {
      await signOut();
      toast({ title: 'Rıza verilmedi', description: CONSENT_DECLINED_MESSAGE });
    };
    return <ConsentGate vars={kvkkVarsFor(dietitian)} working={consent.working} onAccept={consent.accept} onDecline={decline} />;
  }
  if (user && !consentExempt && consent.status === 'locked') {
    return <ConsentLocked contactEmail={KVKK_CONFIG.iletisimEposta} onSignOut={signOut} />;
  }

  return (
    <ConsentProvider value={consent}>
      {PAYMENTS_ENABLED && <TestModeBanner />}
      <IOSInstallBanner />
      {user && !isDietitian && <RemindersScheduler userId={user.id} />}
      <Routes>
        <Route path="/" element={<RoleHome />} />
        <Route path="/dietitian" element={<DietitianDashboard />} />
        <Route path="/dietitian/client/:clientId" element={<ClientDetail />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/history" element={<History />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/messages" element={<Messages />} />
        <Route path="/kvkk" element={<Kvkk />} />
        <Route path="/install" element={<Install />} />
        <Route path="/metabolic-twin" element={<MetabolicTwin />} />
        <Route path="/guide" element={<UserManual />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      {user && !hideBottomNav && <BottomNavBar isDietitian={isDietitian} unreadMessages={unread.total} />}
    </ConsentProvider>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <SubscriptionProvider>
          <AppContent />
        </SubscriptionProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
