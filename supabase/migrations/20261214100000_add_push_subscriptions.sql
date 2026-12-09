-- Diyetisyen kaynaklı anlık bildirim (Web Push).
-- push_subscriptions: danışanın cihaz abonelikleri. Uç nokta ve anahtarlar yalnızca sahibine görünür;
-- gönderim, service role ile çalışan send-push edge fonksiyonundan yapılır (diyetisyen bu satırları okuyamaz).
CREATE TABLE public.push_subscriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  endpoint TEXT NOT NULL UNIQUE,
  keys JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_push_subscriptions_user ON public.push_subscriptions (user_id);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their push subscriptions"
ON public.push_subscriptions FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their push subscriptions"
ON public.push_subscriptions FOR DELETE
USING (auth.uid() = user_id);

-- Abonelik kaydı: aynı cihazda başka hesaba geçilince uç nokta yeni kullanıcıya devredilir
-- (eski hesabın bildirimleri yeni kullanıcıya gitmesin diye). Bu yüzden doğrudan INSERT yerine işlev kullanılır.
CREATE OR REPLACE FUNCTION public.save_push_subscription(p_endpoint TEXT, p_keys JSONB)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Oturum gerekli';
  END IF;
  IF p_endpoint IS NULL OR p_endpoint !~ '^https://' OR length(p_endpoint) > 2000 THEN
    RAISE EXCEPTION 'Geçersiz abonelik adresi';
  END IF;
  IF jsonb_typeof(p_keys -> 'p256dh') IS DISTINCT FROM 'string'
     OR jsonb_typeof(p_keys -> 'auth') IS DISTINCT FROM 'string'
     OR length(p_keys::text) > 1000 THEN
    RAISE EXCEPTION 'Geçersiz abonelik anahtarı';
  END IF;
  INSERT INTO public.push_subscriptions (user_id, endpoint, keys)
  VALUES (auth.uid(), p_endpoint, jsonb_build_object('p256dh', p_keys ->> 'p256dh', 'auth', p_keys ->> 'auth'))
  ON CONFLICT (endpoint) DO UPDATE
    SET user_id = EXCLUDED.user_id, keys = EXCLUDED.keys, created_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.save_push_subscription(TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_push_subscription(TEXT, JSONB) TO authenticated;

-- Bildirim seyreltme: aynı kullanıcıya aynı konu (ör. "plan:2026-12-14") için 10 dakikada en fazla bir bildirim.
-- Politika yok: yalnızca service role (edge fonksiyonu) erişir.
CREATE TABLE public.push_throttle (
  user_id UUID NOT NULL,
  topic TEXT NOT NULL,
  last_sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, topic)
);

ALTER TABLE public.push_throttle ENABLE ROW LEVEL SECURITY;

-- Tek ifadeyle, yarışa dayanıklı "sıra al": son 10 dakikada gönderilmişse false döner.
CREATE OR REPLACE FUNCTION public.claim_push_slot(p_user UUID, p_topic TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.push_throttle (user_id, topic, last_sent_at)
  VALUES (p_user, p_topic, now())
  ON CONFLICT (user_id, topic) DO UPDATE
    SET last_sent_at = now()
    WHERE public.push_throttle.last_sent_at < now() - INTERVAL '10 minutes';
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_push_slot(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_push_slot(UUID, TEXT) TO service_role;
