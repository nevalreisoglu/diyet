import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Header } from '@/components/Header';
import { useAuth } from '@/hooks/useAuth';
import { useRole } from '@/hooks/useRole';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { ClientInsights } from '@/components/dietitian/ClientInsights';
import { PlanEditor } from '@/components/dietitian/PlanEditor';
import { ClientGuideEditor } from '@/components/dietitian/ClientGuideEditor';
import { ClientTracking } from '@/components/dietitian/ClientTracking';
import { ClientMeasurements } from '@/components/dietitian/ClientMeasurements';
import { ClientReports } from '@/components/dietitian/ClientReports';
import { Conversation } from '@/components/Conversation';
import { useUnreadMessages } from '@/hooks/useMessages';
import { badgeText } from '@/lib/messages';
import { ClientMetabolic } from '@/components/dietitian/ClientMetabolic';
import { todayStr } from '@/lib/dates';

interface ClientProfile {
  display_name: string | null;
  target_calories: number | null;
  target_water_ml: number | null;
  current_weight_kg: number | null;
  target_weight_kg: number | null;
}

const TABS = ['insights', 'plan', 'tracking', 'measurements', 'metabolic', 'report', 'messages'];

const ClientDetail = () => {
  const { clientId } = useParams<{ clientId: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { role, isDietitian, loading: roleLoading } = useRole(user?.id);
  const [profile, setProfile] = useState<ClientProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [planDate, setPlanDate] = useState(todayStr());
  // Şablon uygulanınca beslenme rehberi yeniden yüklenir
  const [guideVersion, setGuideVersion] = useState(0);
  // Bildirimden gelindiğinde doğrudan ilgili sekme açılır (?tab=messages)
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(TABS.includes(searchParams.get('tab') ?? '') ? searchParams.get('tab')! : 'insights');
  const unread = useUnreadMessages(user?.id);
  const unreadHere = clientId ? unread.bySender.get(clientId) ?? 0 : 0;

  useEffect(() => {
    if (!authLoading && !user) navigate('/auth');
    if (!roleLoading && user && role === 'client') navigate('/', { replace: true });
  }, [user, authLoading, roleLoading, role, navigate]);

  useEffect(() => {
    if (!clientId || !user) return;
    supabase
      .from('profiles')
      .select('display_name, target_calories, target_water_ml, current_weight_kg, target_weight_kg')
      .eq('user_id', clientId)
      .maybeSingle()
      .then(({ data }) => {
        setProfile((data as ClientProfile | null) ?? null);
        setLoading(false);
      });
  }, [clientId, user]);

  if (authLoading || roleLoading || loading || !user || !clientId || !isDietitian) {
    return (
      <div className="min-h-screen bg-background gradient-hero flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background gradient-hero">
        <Header />
        <main className="container max-w-2xl mx-auto px-4 pt-8 pb-safe space-y-4">
          <p className="text-muted-foreground">Bu danışana erişiminiz yok ya da bağlantı kaldırılmış.</p>
          <Button variant="outline" onClick={() => navigate('/dietitian')} className="gap-2"><ArrowLeft className="h-4 w-4" /> Danışanlara dön</Button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background gradient-hero">
      <Header />
      <main className="container max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-safe space-y-5">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dietitian')} aria-label="Geri"><ArrowLeft className="h-5 w-5" /></Button>
          <div>
            <h1 className="text-xl font-bold text-foreground">{profile.display_name ?? 'İsimsiz danışan'}</h1>
            <p className="text-xs text-muted-foreground">
              {profile.current_weight_kg !== null ? `${Number(profile.current_weight_kg)} kg` : 'Kilo girilmemiş'}
              {profile.target_weight_kg !== null ? ` → hedef ${Number(profile.target_weight_kg)} kg` : ''}
              {profile.target_calories ? ` · ${profile.target_calories} kcal/gün` : ''}
            </p>
          </div>
        </div>

        <Tabs value={tab} onValueChange={setTab} className="space-y-4">
          <TabsList className="grid w-full h-auto grid-cols-4 sm:grid-cols-7">
            <TabsTrigger value="insights">Tanı</TabsTrigger>
            <TabsTrigger value="plan">Plan</TabsTrigger>
            <TabsTrigger value="tracking">Takip</TabsTrigger>
            <TabsTrigger value="measurements">Ölçümler</TabsTrigger>
            <TabsTrigger value="metabolic">Metabolik</TabsTrigger>
            <TabsTrigger value="report">Rapor</TabsTrigger>
            <TabsTrigger value="messages" className="gap-1.5">
              Mesajlar
              {unreadHere > 0 && tab !== 'messages' && (
                <span className="min-w-[16px] h-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-semibold leading-4 text-center" aria-label={`${unreadHere} okunmamış mesaj`}>
                  {badgeText(unreadHere)}
                </span>
              )}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="insights">
            <ClientInsights clientId={clientId} />
          </TabsContent>
          <TabsContent value="plan">
            <div className="space-y-4">
              <PlanEditor dietitianId={user.id} clientId={clientId} date={planDate} onDateChange={setPlanDate} onTemplateApplied={() => setGuideVersion((v) => v + 1)} />
              <ClientGuideEditor key={guideVersion} dietitianId={user.id} clientId={clientId} />
            </div>
          </TabsContent>
          <TabsContent value="tracking">
            <ClientTracking dietitianId={user.id} clientId={clientId} targetCalories={profile.target_calories ?? 2000} targetWaterMl={profile.target_water_ml ?? 2000} />
          </TabsContent>
          <TabsContent value="measurements">
            <ClientMeasurements clientId={clientId} />
          </TabsContent>
          <TabsContent value="report">
            <ClientReports dietitianId={user.id} clientId={clientId} />
          </TabsContent>
          <TabsContent value="messages">
            <Conversation
              me={user.id}
              dietitianId={user.id}
              clientId={clientId}
              emptyText="Henüz mesaj yok. Danışanınıza ilk mesajı siz yazabilirsiniz."
              className="h-[calc(100dvh-20rem)] min-h-[320px]"
            />
          </TabsContent>
          <TabsContent value="metabolic">
            <ClientMetabolic clientId={clientId} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default ClientDetail;
