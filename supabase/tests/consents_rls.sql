-- consents tablosu için RLS ve rıza geri alma testi.
-- Tüm migration'ları uygulanmış BOŞ bir test veritabanında çalıştırın (canlıda değil):
--   psql -v ON_ERROR_STOP=1 -f supabase/tests/consents_rls.sql
-- Hata yoksa son satırda "consents RLS testi geçti" yazar. Her şey geri alınır (ROLLBACK).
BEGIN;

INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
  ('00000000-0000-0000-0000-0000000000d1', 'd1@example.com', '{"role":"dietitian","display_name":"Diyetisyen 1"}'),
  ('00000000-0000-0000-0000-0000000000d2', 'd2@example.com', '{"role":"dietitian","display_name":"Diyetisyen 2"}'),
  ('00000000-0000-0000-0000-0000000000c1', 'c1@example.com', '{"display_name":"papatya"}'),
  ('00000000-0000-0000-0000-0000000000c2', 'c2@example.com', '{"display_name":"lale"}');

INSERT INTO public.dietitian_clients (dietitian_id, client_id) VALUES
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000c2');

CREATE FUNCTION pg_temp.login(p_user UUID) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claim.sub', p_user::text, true);
END;
$$;

SET LOCAL ROLE authenticated;

-- Danışan 1: zorunlu rızalar olmadan kayıt oluşmaz
DO $$
BEGIN
  PERFORM pg_temp.login('00000000-0000-0000-0000-0000000000c1');
  BEGIN
    INSERT INTO public.consents (client_id, text_version, consent_processing, consent_transfer, consent_photos)
    VALUES ('00000000-0000-0000-0000-0000000000c1', '1.0', true, false, false);
    RAISE EXCEPTION 'TEST: zorunlu rıza olmadan kayıt oluştu';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  -- Başkası adına kayıt oluşturulamaz
  BEGIN
    INSERT INTO public.consents (client_id, text_version, consent_processing, consent_transfer)
    VALUES ('00000000-0000-0000-0000-0000000000c2', '1.0', true, true);
    RAISE EXCEPTION 'TEST: başkası adına rıza kaydedildi';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  -- Geçerli onay; zaman, diyetisyen ve geri alma bilgisi istemciden alınmaz
  INSERT INTO public.consents (client_id, dietitian_id, text_version, consent_processing, consent_transfer, consent_photos, accepted_at, withdrawn_at)
  VALUES ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000d2', '1.0', true, true, true, '2000-01-01', '2000-01-02');
  ASSERT (SELECT count(*) FROM public.consents) = 1, 'danışan kendi kaydını görmeli';
  ASSERT (SELECT dietitian_id FROM public.consents) = '00000000-0000-0000-0000-0000000000d1', 'diyetisyen sunucuda belirlenmeli';
  ASSERT (SELECT withdrawn_at IS NULL AND accepted_at > now() - interval '1 minute' FROM public.consents), 'zaman sunucuda belirlenmeli';
  -- Kayıt güncellenemez, silinemez
  UPDATE public.consents SET consent_photos = false;
  ASSERT (SELECT consent_photos FROM public.consents), 'kayıt güncellenmemeli';
  DELETE FROM public.consents;
  ASSERT (SELECT count(*) FROM public.consents) = 1, 'kayıt silinmemeli';
  -- Silinecek örnek veri
  INSERT INTO public.meals (user_id, meal_type, meal_date) VALUES ('00000000-0000-0000-0000-0000000000c1', 'breakfast', current_date);
  INSERT INTO public.water_intake (user_id, amount_ml) VALUES ('00000000-0000-0000-0000-0000000000c1', 200);
END;
$$;

-- Danışan 2 onay verir
DO $$
BEGIN
  PERFORM pg_temp.login('00000000-0000-0000-0000-0000000000c2');
  INSERT INTO public.consents (client_id, text_version, consent_processing, consent_transfer)
  VALUES ('00000000-0000-0000-0000-0000000000c2', '1.0', true, true);
  ASSERT (SELECT count(*) FROM public.consents) = 1, 'danışan başka danışanın kaydını görmemeli';
END;
$$;

-- Diyetisyen 2: başka diyetisyenin danışanının rıza kaydını ve verisini göremez, değiştiremez
DO $$
BEGIN
  PERFORM pg_temp.login('00000000-0000-0000-0000-0000000000d2');
  ASSERT (SELECT count(*) FROM public.consents WHERE client_id = '00000000-0000-0000-0000-0000000000c1') = 0, 'başka diyetisyenin danışanının rızası görünmemeli';
  ASSERT (SELECT count(*) FROM public.consents WHERE client_id = '00000000-0000-0000-0000-0000000000c2') = 1, 'kendi danışanının rızası görünmeli';
  ASSERT (SELECT count(*) FROM public.meals WHERE user_id = '00000000-0000-0000-0000-0000000000c1') = 0, 'başka diyetisyenin danışanının öğünü görünmemeli';
  ASSERT (SELECT count(*) FROM public.profiles WHERE user_id = '00000000-0000-0000-0000-0000000000c1') = 0, 'başka diyetisyenin danışanının profili görünmemeli';
  BEGIN
    INSERT INTO public.consents (client_id, text_version, consent_processing, consent_transfer)
    VALUES ('00000000-0000-0000-0000-0000000000c2', '1.0', true, true);
    RAISE EXCEPTION 'TEST: diyetisyen danışan adına rıza kaydetti';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.withdraw_consent_and_delete_data();
    RAISE EXCEPTION 'TEST: diyetisyen hesabı rıza geri alabildi';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE 'TEST:%' THEN RAISE; END IF;
  END;
END;
$$;

-- Diyetisyen 1 kendi danışanını görür
DO $$
BEGIN
  PERFORM pg_temp.login('00000000-0000-0000-0000-0000000000d1');
  ASSERT (SELECT count(*) FROM public.consents) = 1, 'diyetisyen yalnızca kendi danışanının rızasını görmeli';
  ASSERT (SELECT count(*) FROM public.meals) = 1, 'diyetisyen kendi danışanının öğününü görmeli';
END;
$$;

-- Danışan 1 rızasını geri alır: veriler silinir, kayıt kalır, hesap kilitlenir
DO $$
BEGIN
  PERFORM pg_temp.login('00000000-0000-0000-0000-0000000000c1');
  PERFORM public.withdraw_consent_and_delete_data();
  ASSERT (SELECT count(*) FROM public.meals) = 0, 'öğünler silinmeli';
  ASSERT (SELECT count(*) FROM public.water_intake) = 0, 'su kayıtları silinmeli';
  ASSERT (SELECT count(*) FROM public.dietitian_clients) = 0, 'diyetisyen bağlantısı kaldırılmalı';
  ASSERT (SELECT display_name IS NULL FROM public.profiles WHERE user_id = auth.uid()), 'takma ad silinmeli';
  ASSERT (SELECT count(*) FROM public.consents WHERE withdrawn_at IS NOT NULL) = 1, 'rıza kaydı kalmalı ve geri alındı işaretlenmeli';
  BEGIN
    INSERT INTO public.consents (client_id, text_version, consent_processing, consent_transfer)
    VALUES ('00000000-0000-0000-0000-0000000000c1', '1.0', true, true);
    RAISE EXCEPTION 'TEST: kilitli hesap yeniden rıza verebildi';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE 'TEST:%' THEN RAISE; END IF;
  END;
END;
$$;

-- Diyetisyen 1 geri alınan rızayı görür (bildirim için), danışanın verisini artık göremez
DO $$
BEGIN
  PERFORM pg_temp.login('00000000-0000-0000-0000-0000000000d1');
  ASSERT (SELECT count(*) FROM public.consents WHERE withdrawn_at IS NOT NULL) = 1, 'diyetisyen geri alınan rızayı görmeli';
  ASSERT (SELECT count(*) FROM public.profiles WHERE user_id = '00000000-0000-0000-0000-0000000000c1') = 0, 'bağ kalkınca profil görünmemeli';
END;
$$;

RESET ROLE;
SELECT 'consents RLS testi geçti' AS sonuc;
ROLLBACK;
