import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import { todayStr } from '@/lib/dates';
import { PushSupport, detectPushSupport, firstNotifiableDate, isIOSDevice, urlBase64ToUint8Array } from '@/lib/push';

// Anlık bildirimin tarayıcı ve Supabase'e dokunan tarafı. Her şey "en iyi çaba": hata uygulamayı durdurmaz.

export const currentPushSupport = (): PushSupport => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'unsupported';
  return detectPushSupport({
    isNative: Capacitor.isNativePlatform(),
    hasServiceWorker: 'serviceWorker' in navigator,
    hasPushManager: 'PushManager' in window,
    hasNotification: 'Notification' in window,
    isIOS: isIOSDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints ?? 0),
    isStandalone: window.matchMedia?.('(display-mode: standalone)').matches === true
      || (navigator as Navigator & { standalone?: boolean }).standalone === true,
  });
};

// Servis çalışanı yalnızca yayındaki sürümde kayıtlıdır; geliştirme sunucusunda sonsuza dek beklememek için süre sınırı
const getRegistration = async (): Promise<ServiceWorkerRegistration | null> => {
  if (currentPushSupport() !== 'supported') return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (!existing) return null;
    return await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000)),
    ]);
  } catch {
    return null;
  }
};

const getBrowserSubscription = async () => {
  const registration = await getRegistration();
  return registration ? registration.pushManager.getSubscription() : null;
};

/** Bu cihaz, oturumdaki kullanıcı için kayıtlı mı? */
export const isPushEnabled = async (): Promise<boolean> => {
  try {
    const subscription = await getBrowserSubscription();
    if (!subscription || Notification.permission !== 'granted') return false;
    // RLS yalnızca kendi satırını gösterir: başka hesabın aboneliği "açık" sayılmaz
    const { data, error } = await supabase.from('push_subscriptions').select('id').eq('endpoint', subscription.endpoint).maybeSingle();
    return !error && !!data;
  } catch {
    return false;
  }
};

export type EnablePushResult = 'enabled' | 'denied' | 'not_configured' | 'unavailable' | 'error';

export const enablePush = async (): Promise<EnablePushResult> => {
  try {
    if (currentPushSupport() !== 'supported') return 'unavailable';
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return 'denied';
    const registration = await getRegistration();
    if (!registration) return 'unavailable';

    const { data, error } = await supabase.functions.invoke('send-push', { body: { action: 'key' } });
    const publicKey = typeof data?.publicKey === 'string' ? data.publicKey : null;
    if (error || !publicKey) return 'not_configured';

    let subscription = await registration.pushManager.getSubscription();
    // Sunucu anahtarı değiştiyse eski abonelik işe yaramaz; yenisi alınır
    const currentKey = subscription?.options?.applicationServerKey;
    const wanted = urlBase64ToUint8Array(publicKey);
    if (subscription && currentKey) {
      const have = new Uint8Array(currentKey);
      if (have.length !== wanted.length || have.some((b, i) => b !== wanted[i])) {
        await subscription.unsubscribe();
        subscription = null;
      }
    }
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: wanted });
    }
    const json = subscription.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return 'error';
    const { error: saveError } = await supabase.rpc('save_push_subscription', {
      p_endpoint: json.endpoint,
      p_keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
    });
    if (saveError) {
      console.error('Save push subscription failed:', saveError);
      return 'not_configured';
    }
    return 'enabled';
  } catch (error) {
    console.error('Enable push failed:', error);
    return 'error';
  }
};

/** Aboneliği hem veritabanından hem tarayıcıdan kaldırır. Çıkış yaparken de çağrılır. */
export const disablePush = async (): Promise<void> => {
  try {
    const subscription = await getBrowserSubscription();
    if (!subscription) return;
    await supabase.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint);
    await subscription.unsubscribe();
  } catch (error) {
    console.error('Disable push failed:', error);
  }
};

export type ClientPushKind = 'plan' | 'note';

/**
 * Diyetisyen plan/not kaydedince danışana haber verir. Beklenmez, hata yutulur:
 * bildirim gidemese de kayıt başarılıdır. Seyreltme (10 dk) sunucudadır.
 */
export const notifyClient = (clientId: string | undefined, kind: ClientPushKind, dates: string | string[]): void => {
  if (!clientId) return;
  const date = firstNotifiableDate(Array.isArray(dates) ? dates : [dates], todayStr());
  if (!date) return;
  supabase.functions.invoke('send-push', { body: { clientId, kind, date } }).catch(() => undefined);
};

/** Yeni mesajı karşı tarafa haber verir. Mesajın içeriği gönderilmez; beklenmez, hata yutulur. */
export const notifyNewMessage = (recipientId: string | undefined): void => {
  if (!recipientId) return;
  supabase.functions.invoke('send-push', { body: { kind: 'message', recipientId } }).catch(() => undefined);
};
