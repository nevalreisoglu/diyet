// Anlık bildirim (Web Push) için saf yardımcılar: cihaz desteği ve anahtar dönüşümü.

export type PushSupport =
  | 'supported'
  /** iOS/iPadOS: yalnızca ana ekrana eklenmiş uygulamada çalışır */
  | 'ios-needs-install'
  /** Mağaza uygulaması (Capacitor): web push yok */
  | 'native'
  | 'unsupported';

export interface PushEnvironment {
  isNative: boolean;
  hasServiceWorker: boolean;
  hasPushManager: boolean;
  hasNotification: boolean;
  isIOS: boolean;
  isStandalone: boolean;
}

export const detectPushSupport = (env: PushEnvironment): PushSupport => {
  if (env.isNative) return 'native';
  // iOS Safari sekmesinde PushManager hiç bulunmaz; önce kurulum yönlendirmesi gösterilir
  if (env.isIOS && !env.isStandalone) return 'ios-needs-install';
  if (!env.hasServiceWorker || !env.hasPushManager || !env.hasNotification) return 'unsupported';
  return 'supported';
};

export const isIOSDevice = (userAgent: string, platform: string, maxTouchPoints: number): boolean =>
  /iPad|iPhone|iPod/.test(userAgent) || (platform === 'MacIntel' && maxTouchPoints > 1);

/** VAPID açık anahtarını (base64url) pushManager.subscribe'ın beklediği bayt dizisine çevirir */
export const urlBase64ToUint8Array = (value: string): Uint8Array => {
  const base64 = value.trim().replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

/** Geçmiş günlerdeki düzeltmeler danışana bildirilmez */
export const shouldNotifyForDate = (date: string, today: string): boolean => date >= today;

/** Çok günlü işlemlerde (kopyalama, şablon) tek bildirim gider: bugün ya da sonraki ilk gün için */
export const firstNotifiableDate = (dates: string[], today: string): string | null =>
  [...dates].sort().find((d) => shouldNotifyForDate(d, today)) ?? null;
