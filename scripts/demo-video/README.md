# Demo videosu

`./build.sh` uygulamanın 2–3 dakikalık İngilizce tanıtım videosunu üretir (`demo-video/beslenme-gunlugu-demo.mp4`, 1920×1080).

- **Gerçek arayüz, örnek veri.** Uygulama yerelde çalışır; Supabase yerine `mock-backend.mjs` yanıt verir. Gerçek veritabanına istek gitmez.
- **Kişiler ve değerler uydurmadır** (`seed.mjs`): Elif Kaya (danışan), Dyt. Deniz Aksoy ve diğer danışanlar.
- **Yapay zekâ yanıtları örnek metindir.** Koç özeti, görüşme özeti ve kalori tahmini `seed.mjs` içinde yazılıdır; videoda canlı model çağrılmaz.
- Senaryo ve İngilizce alt metinler `record.mjs` içindedir.
