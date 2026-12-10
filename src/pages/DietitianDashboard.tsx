import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { useAuth } from '@/hooks/useAuth';
import { useRole } from '@/hooks/useRole';
import { useDietitianClients } from '@/hooks/useDietitianLink';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Users, KeyRound, Copy, Check, ChevronRight, UserMinus, BellRing, ShieldAlert } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { rankClients, riskLabels, RiskLevel } from '@/lib/clientRisk';
import { useUnreadMessages } from '@/hooks/useMessages';
import { badgeText } from '@/lib/messages';
import { todayStr } from '@/lib/dates';
import { PlanTemplatesCard } from '@/components/dietitian/PlanTemplatesCard';
import { FoodEquivalentsCard } from '@/components/dietitian/FoodEquivalentsCard';
import { KvkkFooterLink } from '@/components/KvkkFooterLink';
import { consentSummaryText, formatConsentDate, useClientConsents } from '@/hooks/useClientConsents';
import { KVKK_VERSION } from '@/config/kvkk';

const riskDot: Record<RiskLevel, string> = { high: 'bg-red-500', medium: 'bg-amber-500', low: 'bg-green-500' };

const DietitianDashboard = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { role, isDietitian, loading: roleLoading } = useRole(user?.id);
  const { clients, riskAvailable, inviteCode, loading, createInvite, removeClient } = useDietitianClients(user?.id);
  const ranked = useMemo(() => rankClients(clients, todayStr()), [clients]);
  const unread = useUnreadMessages(user?.id);
  const consents = useClientConsents(isDietitian ? user?.id : undefined, KVKK_VERSION);
  const needsAttention = ranked.filter((r) => r.risk.level === 'high');
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!authLoading && !user) navigate('/auth');
    if (!roleLoading && user && role === 'client') navigate('/', { replace: true });
  }, [user, authLoading, roleLoading, role, navigate]);

  const copyCode = async () => {
    if (!inviteCode) return;
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: 'Kod', description: inviteCode });
    }
  };

  if (authLoading || roleLoading || !user || !isDietitian) {
    return (
      <div className="min-h-screen bg-background gradient-hero flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background gradient-hero">
      <Header />
      <main className="container max-w-2xl mx-auto px-4 sm:px-6 pt-8 pb-safe space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Danışanlarım</h1>
          <p className="text-muted-foreground">Planları hazırlayın, takibi tek yerden yapın</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="h-4 w-4 text-primary" />
              Davet Kodu
            </CardTitle>
            <CardDescription>Danışanınız bu kodu Ayarlar → Diyetisyenim bölümüne girerek size bağlanır.</CardDescription>
          </CardHeader>
          <CardContent>
            {inviteCode ? (
              <div className="flex items-center gap-2">
                <code className="text-lg font-mono tracking-widest bg-secondary px-3 py-1.5 rounded-lg text-foreground">{inviteCode}</code>
                <Button variant="outline" size="sm" onClick={copyCode} className="gap-1.5">
                  {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Kopyalandı' : 'Kopyala'}
                </Button>
              </div>
            ) : (
              <Button onClick={createInvite} className="gap-2">
                <KeyRound className="h-4 w-4" />
                Kod oluştur
              </Button>
            )}
          </CardContent>
        </Card>

        {consents.withdrawals.length > 0 && (
          <Card className="border-amber-500/40" data-consent-withdrawals>
            <CardContent className="flex items-start gap-3 pt-6">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="space-y-1 text-sm">
                {consents.withdrawals.map((at) => (
                  <p key={at} className="text-foreground">Bir danışanınız rızasını geri aldı. <span className="text-muted-foreground">({formatConsentDate(at)})</span></p>
                ))}
                <p className="text-xs text-muted-foreground">Danışanın uygulamadaki verileri silindi ve bağlantınız kaldırıldı.</p>
              </div>
            </CardContent>
          </Card>
        )}

        {riskAvailable && !loading && clients.length > 0 && (
          <Card className={needsAttention.length > 0 ? 'border-red-500/40' : 'border-green-500/40'}>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <BellRing className="h-4 w-4 text-primary" />
                Bugün ilgi bekleyenler {needsAttention.length > 0 && <span className="text-muted-foreground font-normal">({needsAttention.length})</span>}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {needsAttention.length === 0 ? (
                <p className="text-sm text-muted-foreground">Bugün acil ilgi bekleyen danışan yok.</p>
              ) : (
                <ul className="space-y-2">
                  {needsAttention.slice(0, 5).map(({ overview: c, risk }) => (
                    <li key={c.linkId}>
                      <button type="button" onClick={() => navigate(`/dietitian/client/${c.clientId}`)} className="w-full text-left">
                        <span className="text-sm font-medium text-foreground">{c.displayName ?? 'İsimsiz danışan'}</span>
                        <span className="text-sm text-muted-foreground"> — {risk.signals[0].text.toLocaleLowerCase('tr-TR')}</span>
                      </button>
                    </li>
                  ))}
                  {needsAttention.length > 5 && <li className="text-xs text-muted-foreground">ve {needsAttention.length - 5} danışan daha</li>}
                </ul>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4 text-primary" />
              Danışanlar {clients.length > 0 && <span className="text-muted-foreground font-normal">({clients.length})</span>}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            ) : clients.length === 0 ? (
              <p className="text-sm text-muted-foreground">Henüz danışan yok. Davet kodunuzu paylaşın.</p>
            ) : (
              <div className="divide-y divide-border">
                {ranked.map(({ overview: c, risk }) => (
                  <div key={c.linkId} className="flex items-center gap-3 py-3">
                    <button
                      type="button"
                      onClick={() => navigate(`/dietitian/client/${c.clientId}`)}
                      className="flex-1 flex items-center justify-between text-left min-w-0"
                    >
                      <div className="min-w-0 flex items-start gap-2.5">
                        {riskAvailable && (
                          <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${riskDot[risk.level]}`} role="img" aria-label={`Risk: ${riskLabels[risk.level]}`} />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{c.displayName ?? 'İsimsiz danışan'}</p>
                          {riskAvailable ? (
                            <p className="text-xs text-muted-foreground truncate">
                              {risk.reason}
                              {c.adherenceLast7 !== null ? ` · uyum %${c.adherenceLast7}` : ''}
                            </p>
                          ) : (
                            <p className="text-xs text-muted-foreground">
                              {c.currentWeightKg !== null ? `${c.currentWeightKg} kg` : 'Kilo girilmemiş'}
                              {c.targetCalories ? ` · hedef ${c.targetCalories} kcal` : ''}
                            </p>
                          )}
                          {consents.available && (
                            <p className="text-xs text-muted-foreground truncate" data-consent-status>{consentSummaryText(consents.byClient.get(c.clientId))}</p>
                          )}
                        </div>
                      </div>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {(unread.bySender.get(c.clientId) ?? 0) > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[11px] font-semibold leading-[18px] text-center" aria-label={`${unread.bySender.get(c.clientId)} okunmamış mesaj`}>
                            {badgeText(unread.bySender.get(c.clientId) ?? 0)}
                          </span>
                        )}
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </span>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => {
                        if (window.confirm(`${c.displayName ?? 'Bu danışan'} listeden kaldırılsın mı? Planlara erişiminiz kapanır.`)) removeClient(c.linkId);
                      }}
                      aria-label="Danışanı kaldır"
                    >
                      <UserMinus className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <PlanTemplatesCard dietitianId={user.id} />

        <FoodEquivalentsCard clientNames={new Map(clients.map((c) => [c.clientId, c.displayName ?? 'İsimsiz danışan']))} />

        <KvkkFooterLink />
      </main>
    </div>
  );
};

export default DietitianDashboard;
