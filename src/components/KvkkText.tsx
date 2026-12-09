import { KVKK_CONSENT, KVKK_CONSENT_CLOSING, KVKK_NOTICE, KvkkDocument } from '@/content/kvkk';

const DocumentBody = ({ doc, closing }: { doc: KvkkDocument; closing?: string }) => (
  <div className="space-y-3 text-sm leading-relaxed text-foreground">
    <p>{doc.intro}</p>
    {doc.sections.map((section) => (
      <section key={section.title} className="space-y-1.5">
        <h3 className="font-semibold">{section.title}</h3>
        {section.items && (
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            {section.items.map((item) => <li key={item}>{item}</li>)}
          </ul>
        )}
        {section.paragraphs?.map((p) => <p key={p} className="text-muted-foreground">{p}</p>)}
      </section>
    ))}
    {closing && <p>{closing}</p>}
  </div>
);

export const KvkkNoticeText = () => <DocumentBody doc={KVKK_NOTICE} />;
export const KvkkConsentText = () => <DocumentBody doc={KVKK_CONSENT} closing={KVKK_CONSENT_CLOSING} />;
