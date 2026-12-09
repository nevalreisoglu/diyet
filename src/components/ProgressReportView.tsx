import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDateShort } from '@/lib/dates';
import { formatChange, formatValue, ReportSnapshot } from '@/lib/progressReport';

interface DocumentProps {
  snapshot: ReportSnapshot;
  note: string | null;
  goal: string | null;
  publishedAt: string | null;
}

const formatDay = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="report-section space-y-2">
    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
    {children}
  </section>
);

// Raporun kendisi: ekranda ve yazdırmada aynı belge. Yalnızca anlık görüntüden çizilir.
export const ProgressReportDocument = ({ snapshot, note, goal, publishedAt }: DocumentProps) => {
  const { adherence } = snapshot;
  return (
    <article className="report-document mx-auto w-full max-w-2xl space-y-6 bg-card text-foreground p-5 sm:p-8 rounded-2xl">
      <header className="space-y-1 border-b border-border pb-4">
        <p className="text-xs text-muted-foreground">İlerleme raporu · Hazırlayan: {snapshot.dietitianName}</p>
        <h2 className="text-2xl font-bold">{snapshot.clientName}</h2>
        <p className="text-sm text-muted-foreground">
          {formatDay(snapshot.periodStart)} – {formatDay(snapshot.periodEnd)}
          {publishedAt ? ` · ${formatDay(publishedAt.slice(0, 10))} tarihinde paylaşıldı` : ' · Taslak'}
        </p>
      </header>

      <Section title="Ölçümler">
        {snapshot.measurements.length === 0 ? (
          <p className="text-sm text-muted-foreground">Bu dönemde kayıtlı ölçüm yok.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            {snapshot.measurements.map((m) => {
              const first = m.points[0];
              const last = m.points[m.points.length - 1];
              return (
                <div key={m.metric} className="rounded-xl border border-border p-3 space-y-1">
                  <p className="text-xs text-muted-foreground">{m.label}</p>
                  <p className="text-xl font-bold tabular-nums">{formatValue(last.value, m.unit)}</p>
                  {m.change !== null ? (
                    <p className="text-xs text-muted-foreground">
                      {formatValue(first.value, m.unit)} → {formatValue(last.value, m.unit)} · <span className="font-medium text-foreground">{formatChange(m.change, m.unit)}</span>
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">Tek ölçüm: {formatDateShort(last.date)}</p>
                  )}
                  {m.points.length > 2 && (
                    <p className="text-[11px] text-muted-foreground">
                      {m.points.map((p) => `${formatDateShort(p.date)}: ${String(p.value).replace('.', ',')}`).join(' · ')}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Section>

      <Section title="Plana uyum">
        {adherence.averagePct === null ? (
          <p className="text-sm text-muted-foreground">Bu dönemde uyum hesaplanacak kadar planlı ve kayıtlı gün yok.</p>
        ) : (
          <div className="space-y-1">
            <p className="text-sm">
              <span className="text-2xl font-bold tabular-nums">%{adherence.averagePct}</span>
              <span className="text-muted-foreground"> ortalama uyum · {adherence.totalDays} günün {adherence.loggedDays} gününde kayıt var</span>
            </p>
            {adherence.trendText && <p className="text-sm text-muted-foreground">{adherence.trendText}</p>}
          </div>
        )}
      </Section>

      {snapshot.strengths.length > 0 && (
        <Section title="Güçlü yönler">
          <ul className="list-disc pl-5 space-y-1 text-sm">{snapshot.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
        </Section>
      )}

      {snapshot.improvements.length > 0 && (
        <Section title="Gelişim alanı">
          <ul className="list-disc pl-5 space-y-1 text-sm">{snapshot.improvements.map((s) => <li key={s}>{s}</li>)}</ul>
        </Section>
      )}

      {note && (
        <Section title="Diyetisyeninizin notu">
          <p className="text-sm whitespace-pre-line">{note}</p>
        </Section>
      )}

      {goal && (
        <Section title="Gelecek dönemin hedefi">
          <p className="text-sm font-medium whitespace-pre-line">{goal}</p>
        </Section>
      )}
    </article>
  );
};

interface OverlayProps extends DocumentProps {
  onClose: () => void;
}

// Salt okunur tam ekran görünüm. body'ye ayrı bir kök olarak eklenir ki yazdırırken sayfanın kalanı gizlenebilsin.
export const ProgressReportOverlay = ({ onClose, ...document_ }: OverlayProps) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return createPortal(
    <div className="print-report-root fixed inset-0 z-50 overflow-y-auto bg-background" role="dialog" aria-modal="true" aria-label="İlerleme raporu">
      <div className="no-print sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-border bg-background/95 px-4 py-2.5 backdrop-blur">
        <Button variant="ghost" size="sm" onClick={onClose} className="gap-1.5"><X className="h-4 w-4" /> Kapat</Button>
        <Button size="sm" onClick={() => window.print()} className="gap-1.5"><Printer className="h-4 w-4" /> Yazdır / PDF kaydet</Button>
      </div>
      <div className="px-3 py-4 sm:py-8">
        <ProgressReportDocument {...document_} />
      </div>
    </div>,
    document.body,
  );
};
