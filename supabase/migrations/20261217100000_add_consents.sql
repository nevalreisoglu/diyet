-- KVKK (pilot): danışanın açık rıza kayıtları.
-- Her onay yeni satırdır (denetim izi); satırlar güncellenmez ve silinmez.
-- Rıza geri alındığında yalnızca withdrawn_at doldurulur ve danışanın verileri silinir.

-- Aydınlatma metninde gösterilen diyetisyen iletişim bilgisi (e-posta ya da telefon)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS contact_info TEXT;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_contact_info_length;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_contact_info_length CHECK (contact_info IS NULL OR char_length(contact_info) <= 120);

CREATE TABLE public.consents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID NOT NULL,
  -- Onay anında bağlı olunan diyetisyen; danışan henüz bağlanmadıysa boş kalır
  dietitian_id UUID,
  text_version TEXT NOT NULL CHECK (char_length(text_version) BETWEEN 1 AND 40),
  consent_processing BOOLEAN NOT NULL,
  consent_transfer BOOLEAN NOT NULL,
  consent_photos BOOLEAN NOT NULL DEFAULT false,
  accepted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  withdrawn_at TIMESTAMP WITH TIME ZONE,
  -- İki zorunlu rıza olmadan kayıt oluşmaz
  CHECK (consent_processing AND consent_transfer)
);

CREATE INDEX idx_consents_client ON public.consents (client_id, accepted_at);
CREATE INDEX idx_consents_dietitian ON public.consents (dietitian_id);

ALTER TABLE public.consents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clients can view their consents"
ON public.consents FOR SELECT
USING (auth.uid() = client_id);

CREATE POLICY "Clients can record their consents"
ON public.consents FOR INSERT
WITH CHECK (auth.uid() = client_id);

-- Diyetisyen yalnızca kendi danışanlarının kaydını okur (bağlıyken ya da onay ona verilmişse)
CREATE POLICY "Dietitians can view their clients consents"
ON public.consents FOR SELECT
USING (auth.uid() = dietitian_id OR public.is_dietitian_of(client_id));

-- UPDATE / DELETE politikası yok.

-- Zaman ve diyetisyen istemciden alınmaz; rızasını geri almış (kilitli) hesap yeni onay veremez
CREATE OR REPLACE FUNCTION public.consents_set_defaults()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.consents WHERE client_id = NEW.client_id AND withdrawn_at IS NOT NULL) THEN
    RAISE EXCEPTION 'Rıza geri alındığı için hesap kilitli';
  END IF;
  NEW.accepted_at := now();
  NEW.withdrawn_at := NULL;
  NEW.dietitian_id := (
    SELECT dietitian_id FROM public.dietitian_clients
    WHERE client_id = NEW.client_id AND status = 'active'
    ORDER BY created_at DESC LIMIT 1
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER consents_set_defaults
BEFORE INSERT ON public.consents
FOR EACH ROW EXECUTE FUNCTION public.consents_set_defaults();

-- Rızayı geri al ve verileri sil: yalnızca danışanın kendisi, yalnızca bu işlevle.
-- Rıza kayıtları silinmez (ispat); hesap kilitlenir (yeni onay verilemez).
CREATE OR REPLACE FUNCTION public.withdraw_consent_and_delete_data()
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_dietitian UUID;
  v_count INTEGER;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Oturum gerekli';
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE user_id = v_uid AND role = 'dietitian') THEN
    RAISE EXCEPTION 'Bu işlem yalnızca danışan hesabı içindir';
  END IF;

  SELECT dietitian_id INTO v_dietitian FROM public.dietitian_clients
  WHERE client_id = v_uid AND status = 'active'
  ORDER BY created_at DESC LIMIT 1;

  UPDATE public.consents
  SET withdrawn_at = now(), dietitian_id = COALESCE(v_dietitian, dietitian_id)
  WHERE client_id = v_uid AND withdrawn_at IS NULL;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count = 0 THEN
    RAISE EXCEPTION 'Geri alınacak rıza bulunamadı';
  END IF;

  -- Öğünler (food_items öğünle birlikte silinir), içecek, su, egzersiz
  DELETE FROM public.meals WHERE user_id = v_uid;
  DELETE FROM public.water_intake WHERE user_id = v_uid;
  DELETE FROM public.beverage_intake WHERE user_id = v_uid;
  DELETE FROM public.exercise_log WHERE user_id = v_uid;
  DELETE FROM public.custom_foods WHERE user_id = v_uid;
  DELETE FROM public.meal_schedules WHERE user_id = v_uid;
  DELETE FROM public.calorie_cache WHERE user_id = v_uid;
  DELETE FROM public.achievements WHERE user_id = v_uid;
  DELETE FROM public.daily_summaries WHERE user_id = v_uid;
  -- Ölçüler ve beyanlar
  DELETE FROM public.body_measurements WHERE user_id = v_uid;
  DELETE FROM public.client_intake WHERE user_id = v_uid;
  DELETE FROM public.weekly_checkins WHERE user_id = v_uid;
  -- Plan ve diyetisyen içerikleri (plan_items plan günüyle birlikte silinir)
  DELETE FROM public.plan_items WHERE client_id = v_uid;
  DELETE FROM public.plan_days WHERE client_id = v_uid;
  DELETE FROM public.client_briefs WHERE client_id = v_uid;
  DELETE FROM public.progress_reports WHERE client_id = v_uid;
  DELETE FROM public.food_equivalents WHERE client_id = v_uid;
  -- Mesajlar ve bildirim kayıtları
  DELETE FROM public.messages WHERE client_id = v_uid;
  DELETE FROM public.push_subscriptions WHERE user_id = v_uid;
  DELETE FROM public.push_throttle WHERE user_id = v_uid;
  -- Diyetisyen bağlantısı
  DELETE FROM public.dietitian_clients WHERE client_id = v_uid;
  -- Profil satırı kalır (hesap türü için) ama içi boşaltılır
  UPDATE public.profiles
  SET display_name = NULL, age = NULL, gender = NULL, height_cm = NULL,
      current_weight_kg = NULL, target_weight_kg = NULL, weight_goal_weeks = NULL,
      target_calories = NULL, target_water_ml = NULL
  WHERE user_id = v_uid;

  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.withdraw_consent_and_delete_data() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.withdraw_consent_and_delete_data() TO authenticated;
