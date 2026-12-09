import { Bell } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { usePushSubscription } from '@/hooks/usePushSubscription';

// Diyetisyen tarafı: danışan mesaj yazınca bu cihaza bildirim
export const MessageNotificationsCard = ({ userId }: { userId: string }) => {
  const push = usePushSubscription(userId);
  if (push.support === 'native') return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-primary" />
          Bildirimler
        </CardTitle>
        <CardDescription>Danışanlarınız mesaj yazdığında haberdar olun.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <label className={`flex items-start gap-3 ${push.support === 'supported' ? 'cursor-pointer' : 'opacity-70'}`}>
          <Checkbox
            checked={push.enabled}
            disabled={push.working || push.support !== 'supported'}
            onCheckedChange={(c) => push.toggle(c === true)}
            className="mt-0.5"
          />
          <div>
            <p className="text-sm font-medium text-foreground">Danışan mesajlarında bildirim al</p>
            <p className="text-xs text-muted-foreground">Uygulama kapalıyken de bu cihaza bildirim gelir. Mesajın içeriği bildirimde görünmez.</p>
          </div>
        </label>
        {push.support === 'ios-needs-install' && (
          <p className="pl-7 text-xs text-muted-foreground">
            iPhone ve iPad'de bildirim yalnızca ana ekrana eklenmiş uygulamada çalışır: Safari'de Paylaş → "Ana Ekrana Ekle" deyin, uygulamayı oradan açıp bu anahtarı açın.
          </p>
        )}
        {push.support === 'unsupported' && (
          <p className="pl-7 text-xs text-muted-foreground">Bu tarayıcı anlık bildirimi desteklemiyor.</p>
        )}
      </CardContent>
    </Card>
  );
};
