import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Conversation } from '@/components/Conversation';
import { useAuth } from '@/hooks/useAuth';
import { useRole } from '@/hooks/useRole';
import { useMyDietitian } from '@/hooks/useDietitianLink';

// Danışan tarafı: diyetisyeniyle sohbet. Ayarlar > Diyetisyenim kartından açılır.
const Messages = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { role, loading: roleLoading } = useRole(user?.id);
  const { dietitian, loading } = useMyDietitian(user?.id);

  useEffect(() => {
    if (!authLoading && !user) navigate('/auth');
    if (!roleLoading && user && role === 'dietitian') navigate('/dietitian', { replace: true });
  }, [user, authLoading, roleLoading, role, navigate]);

  if (authLoading || roleLoading || loading || !user) {
    return (
      <div className="min-h-screen bg-background gradient-hero flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background gradient-hero">
      <Header />
      <main className="container max-w-2xl mx-auto px-4 sm:px-6 pt-6 pb-safe space-y-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/settings')} aria-label="Geri"><ArrowLeft className="h-5 w-5" /></Button>
          <div>
            <h1 className="text-xl font-bold text-foreground">{dietitian?.displayName ?? 'Diyetisyenim'}</h1>
            <p className="text-xs text-muted-foreground">Mesajlar</p>
          </div>
        </div>
        {dietitian ? (
          <Conversation
            me={user.id}
            dietitianId={dietitian.dietitianId}
            clientId={user.id}
            emptyText="Henüz mesaj yok. Diyetisyeninize ilk mesajı siz yazabilirsiniz."
            className="h-[calc(100dvh-17rem)] min-h-[320px]"
          />
        ) : (
          <p className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
            Mesajlaşmak için önce Ayarlar'dan diyetisyeninize bağlanın.
          </p>
        )}
      </main>
    </div>
  );
};

export default Messages;
