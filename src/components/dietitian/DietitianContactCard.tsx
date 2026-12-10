import { useEffect, useState } from 'react';
import { Contact, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

const MAX_CONTACT = 120;

// Diyetisyenin, danışanlarına gösterilen aydınlatma metninde (veri sorumlusu) yer alan iletişim bilgisi.
export const DietitianContactCard = ({ userId }: { userId: string }) => {
  const { toast } = useToast();
  const [contact, setContact] = useState('');
  const [available, setAvailable] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    supabase.from('profiles').select('contact_info').eq('user_id', userId).maybeSingle().then(({ data, error }) => {
      // Sütun henüz eklenmemiş veritabanında kart gösterilmez
      if (cancelled || error) return;
      setContact(data?.contact_info ?? '');
      setAvailable(true);
    });
    return () => { cancelled = true; };
  }, [userId]);

  if (!available) return null;

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from('profiles').update({ contact_info: contact.trim() || null }).eq('user_id', userId);
    setSaving(false);
    toast(error
      ? { title: 'Kaydedilemedi', description: 'Lütfen tekrar deneyin.', variant: 'destructive' as const }
      : { title: 'Kaydedildi', description: 'İletişim bilginiz danışanlarınızın aydınlatma metninde gösterilir.' });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Contact className="h-5 w-5 text-primary" />
          KVKK iletişim bilginiz
        </CardTitle>
        <CardDescription>
          Danışanlarınızın verilerinin veri sorumlusu sizsiniz. Adınız ve bu iletişim bilgisi, danışanlarınıza gösterilen Aydınlatma Metni'nde yer alır.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <Label htmlFor="contactInfo">E-posta veya telefon</Label>
        <div className="flex gap-2">
          <Input id="contactInfo" value={contact} onChange={(e) => setContact(e.target.value)} maxLength={MAX_CONTACT} placeholder="ornek@email.com" className="max-w-xs" />
          <Button type="button" variant="outline" onClick={save} disabled={saving} className="gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Kaydet
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
