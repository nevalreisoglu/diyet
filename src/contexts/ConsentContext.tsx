import { createContext, ReactNode, useContext } from 'react';
import type { ConsentApi } from '@/hooks/useConsent';

// Rıza durumu uygulama genelinde tek yerden okunur (Ayarlar, fotoğraf yükleme alanı).
const ConsentContext = createContext<ConsentApi | null>(null);

export const ConsentProvider = ({ value, children }: { value: ConsentApi; children: ReactNode }) => (
  <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>
);

export const useConsentContext = (): ConsentApi => {
  const value = useContext(ConsentContext);
  if (!value) throw new Error('useConsentContext, ConsentProvider içinde kullanılmalıdır');
  return value;
};

/** Sağlayıcı dışında da güvenle çağrılır: rıza akışı yoksa fotoğraf alanı gizlenmez */
export const usePhotosAllowed = (): boolean => useContext(ConsentContext)?.photosAllowed ?? true;
