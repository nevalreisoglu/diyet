import { buildKvkkConsent, buildKvkkNotice, FREE_TEXT_WARNING, KvkkVars } from '@/content/kvkk';

/** Aydınlatma Metni'nin gövdesi (başlık hariç) */
export const KvkkNoticeText = ({ vars }: { vars: KvkkVars }) => {
  const notice = buildKvkkNotice(vars);
  return (
    <div className="space-y-3 text-sm leading-relaxed text-foreground">
      <p className="text-xs text-muted-foreground">{notice.versionLine}</p>
      <p>{notice.intro}</p>
      {notice.sections.map((section) => (
        <section key={section.title} className="space-y-1.5">
          <h3 className="font-semibold">{section.title}</h3>
          {section.lead?.map((p) => <p key={p} className="text-muted-foreground">{p}</p>)}
          {section.items && (
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              {section.items.map((item) => <li key={item}>{item}</li>)}
            </ul>
          )}
          {section.paragraphs?.map((p) => <p key={p} className="text-muted-foreground">{p}</p>)}
        </section>
      ))}
    </div>
  );
};

/** Açık Rıza Beyanı'nın salt okunur hali (metin sayfası için) */
export const KvkkConsentText = () => {
  const consent = buildKvkkConsent();
  return (
    <div className="space-y-3 text-sm leading-relaxed text-foreground">
      <p className="text-xs text-muted-foreground">{consent.versionLine}</p>
      <p>{consent.intro}</p>
      <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
        {consent.items.map((item) => (
          <li key={item.key}><strong className="text-foreground">{item.tag}</strong> {item.text}</li>
        ))}
      </ul>
      {consent.closing.map((p) => <p key={p} className="text-muted-foreground">{p}</p>)}
    </div>
  );
};

/** Serbest metin alanlarının altına konan uyarı */
export const FreeTextWarning = ({ className = '' }: { className?: string }) => (
  <p className={`text-xs text-muted-foreground ${className}`}>{FREE_TEXT_WARNING}</p>
);
