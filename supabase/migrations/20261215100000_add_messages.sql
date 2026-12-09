-- Diyetisyen ve danışan arası mesajlaşma (yalnızca metin).
-- Yalnızca iki taraf okur. Göndermek için aralarında aktif bağ gerekir; bağ kaldırılınca
-- eski mesajlar okunabilir kalır ama yenisi gönderilemez. Mesaj düzenlenemez ve silinemez.
CREATE TABLE public.messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  dietitian_id UUID NOT NULL,
  client_id UUID NOT NULL,
  sender_id UUID NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  read_at TIMESTAMP WITH TIME ZONE,
  CHECK (sender_id IN (dietitian_id, client_id)),
  CHECK (dietitian_id <> client_id),
  CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000)
);

CREATE INDEX idx_messages_conversation ON public.messages (dietitian_id, client_id, created_at);
CREATE INDEX idx_messages_unread ON public.messages (dietitian_id, client_id) WHERE read_at IS NULL;

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Parties can read their messages"
ON public.messages FOR SELECT
USING (auth.uid() = dietitian_id OR auth.uid() = client_id);

CREATE POLICY "Parties can send while linked"
ON public.messages FOR INSERT
WITH CHECK (
  auth.uid() = sender_id
  AND sender_id IN (dietitian_id, client_id)
  AND EXISTS (
    SELECT 1 FROM public.dietitian_clients dc
    WHERE dc.dietitian_id = messages.dietitian_id
      AND dc.client_id = messages.client_id
      AND dc.status = 'active'
  )
);

-- Zaman ve okunma bilgisi istemciden alınmaz
CREATE OR REPLACE FUNCTION public.messages_set_defaults()
RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
  NEW.created_at := now();
  NEW.read_at := NULL;
  NEW.body := btrim(NEW.body);
  RETURN NEW;
END;
$$;

CREATE TRIGGER messages_set_defaults
BEFORE INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION public.messages_set_defaults();

-- UPDATE politikası yok: okundu işareti yalnızca bu işlevle, yalnızca alıcı tarafından konur.
CREATE OR REPLACE FUNCTION public.mark_messages_read(p_other UUID)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN 0;
  END IF;
  UPDATE public.messages
  SET read_at = now()
  WHERE read_at IS NULL
    AND sender_id = p_other
    AND ((dietitian_id = auth.uid() AND client_id = p_other) OR (client_id = auth.uid() AND dietitian_id = p_other));
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_messages_read(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_messages_read(UUID) TO authenticated;

-- Canlı güncelleme (Realtime). Yayın yoksa (yerel/boş veritabanı) atlanır.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'messages') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;
END;
$$;

-- Mesaj bildirimi plan bildiriminden daha kısa aralıkla seyreltilir; süre parametreli sürüm.
CREATE OR REPLACE FUNCTION public.claim_push_slot_within(p_user UUID, p_topic TEXT, p_seconds INTEGER)
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.push_throttle (user_id, topic, last_sent_at)
  VALUES (p_user, p_topic, now())
  ON CONFLICT (user_id, topic) DO UPDATE
    SET last_sent_at = now()
    WHERE public.push_throttle.last_sent_at < now() - make_interval(secs => GREATEST(p_seconds, 1));
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_push_slot_within(UUID, TEXT, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_push_slot_within(UUID, TEXT, INTEGER) TO service_role;
