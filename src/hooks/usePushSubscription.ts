import { useCallback, useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { PushSupport } from '@/lib/push';
import { currentPushSupport, disablePush, enablePush, isPushEnabled } from '@/lib/pushClient';

// "Diyetisyenimden bildirim al" anahtarının durumu: bu cihazın aboneliği
export const usePushSubscription = (userId: string | undefined) => {
  const { toast } = useToast();
  const [support] = useState<PushSupport>(() => currentPushSupport());
  const [enabled, setEnabled] = useState(false);
  const [working, setWorking] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!userId || support !== 'supported') {
      setEnabled(false);
      return;
    }
    isPushEnabled().then((value) => { if (!cancelled) setEnabled(value); });
    return () => { cancelled = true; };
  }, [userId, support]);

  const toggle = useCallback(async (next: boolean) => {
    setWorking(true);
    try {
      if (!next) {
        await disablePush();
        setEnabled(false);
        return;
      }
      const result = await enablePush();
      setEnabled(result === 'enabled');
      if (result === 'denied') {
        toast({ title: 'Bildirim izni verilmedi', description: 'İzni cihaz ya da tarayıcı ayarlarından açabilirsiniz.' });
      } else if (result === 'not_configured') {
        toast({ title: 'Bildirimler henüz etkin değil', description: 'Lütfen daha sonra tekrar deneyin.' });
      } else if (result !== 'enabled') {
        toast({ title: 'Bildirim açılamadı', description: 'Bu cihazda bildirim şu an kullanılamıyor.', variant: 'destructive' });
      }
    } finally {
      setWorking(false);
    }
  }, [toast]);

  return { support, enabled, working, toggle };
};
