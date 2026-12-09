import { useState } from 'react';
import { ChevronRight, FileText } from 'lucide-react';
import { ProgressReportOverlay } from '@/components/ProgressReportView';
import { ProgressReport, useMyReports } from '@/hooks/useProgressReports';
import { formatDateShort } from '@/lib/dates';

// Danışan tarafı: diyetisyenin yayımladığı raporlar, salt okunur. Rapor yoksa hiç görünmez.
export const MyReportsCard = ({ userId }: { userId: string }) => {
  const { reports } = useMyReports(userId);
  const [open, setOpen] = useState<ProgressReport | null>(null);
  if (reports.length === 0) return null;

  return (
    <section className="rounded-2xl border border-primary/30 bg-card p-4 space-y-2">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground"><FileText className="h-4 w-4 text-primary" /> Raporlarım</h3>
      <ul className="divide-y divide-border">
        {reports.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => setOpen(r)} className="w-full flex items-center justify-between gap-3 py-2.5 text-left">
              <span className="min-w-0">
                <span className="block text-sm font-medium text-foreground">{formatDateShort(r.period_start)} – {formatDateShort(r.period_end)}</span>
                <span className="block text-xs text-muted-foreground truncate">
                  {r.snapshot.dietitianName}{r.snapshot.adherence.averagePct !== null ? ` · uyum %${r.snapshot.adherence.averagePct}` : ''}
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </button>
          </li>
        ))}
      </ul>
      {open && (
        <ProgressReportOverlay snapshot={open.snapshot} note={open.dietitian_note} goal={open.next_goal} publishedAt={open.published_at} onClose={() => setOpen(null)} />
      )}
    </section>
  );
};
