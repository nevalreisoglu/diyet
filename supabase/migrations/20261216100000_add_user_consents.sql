-- KVKK onay kayıtları: kim, hangi metne (aydınlatma / açık rıza), hangi sürümüne, ne zaman onay verdi;
-- geri aldıysa ne zaman. Kayıtlar silinmez ve değiştirilmez (ispat için); geri alma yalnızca işlevle yapılır.
CREATE TABLE public.user_consents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('notice', 'explicit')),
  version TEXT NOT NULL CHECK (char_length(version) BETWEEN 1 AND 40),
  accepted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  withdrawn_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_user_consents_user ON public.user_consents (user_id, kind, version);

ALTER TABLE public.user_consents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their consents"
ON public.user_consents FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can record their consents"
ON public.user_consents FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Onay zamanı istemciden alınmaz; kayıt "geri alınmış" olarak eklenemez
CREATE OR REPLACE FUNCTION public.user_consents_set_defaults()
RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
  NEW.accepted_at := now();
  NEW.withdrawn_at := NULL;
  RETURN NEW;
END;
$$;

CREATE TRIGGER user_consents_set_defaults
BEFORE INSERT ON public.user_consents
FOR EACH ROW EXECUTE FUNCTION public.user_consents_set_defaults();

-- UPDATE / DELETE politikası yok. Açık rıza yalnızca bu işlevle, yalnızca sahibi tarafından geri alınır.
CREATE OR REPLACE FUNCTION public.withdraw_explicit_consent()
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN 0;
  END IF;
  UPDATE public.user_consents
  SET withdrawn_at = now()
  WHERE user_id = auth.uid() AND kind = 'explicit' AND withdrawn_at IS NULL;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.withdraw_explicit_consent() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.withdraw_explicit_consent() TO authenticated;
