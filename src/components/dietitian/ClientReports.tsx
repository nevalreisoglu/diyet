import { useEffect, useRef, useState } from 'react';
import { Eye, FilePlus2, Loader2, Send, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ProgressReportOverlay } from '@/components/ProgressReportView';
import { ProgressReport, useFirstRecordDate, useProgressReports } from '@/hooks/useProgressReports';
import { addDays, formatDateShort, todayStr } from '@/lib/dates';
import { defaultPeriodStart, MAX_REPORT_GOAL, MAX_REPORT_NOTE, ReportSnapshot, validatePeriod } from '@/lib/progressReport';

interface Props {
  dietitianId: string;
  clientId: string;
}

// Taslak düzenleyici: not, hedef ve rapora girecek satırlar. Sayılar değiştirilemez; yalnızca satır çıkarılabilir.
const DraftEditor = ({ report, working, onSave, onPublish, onPreview }: {
  report: ProgressReport;
  working: boolean;
  onSave: (changes: { note: string; goal: string; snapshot: ReportSnapshot }) => Promise<unknown>;
  onPublish: (changes: { note: string; goal: string; snapshot: ReportSnapshot }) => void;
  onPreview: (changes: { note: string; goal: string; snapshot: ReportSnapshot }) => void;
}) => {
  const [note, setNote] = useState(report.dietitian_note ?? '');
  const [goal, setGoal] = useState(report.next_goal ?? '');
  const [snapshot, setSnapshot] = useState(report.snapshot);

  useEffect(() => {
    setNote(report.dietitian_note ?? '');
    setGoal(report.next_goal ?? '');
    setSnapshot(report.snapshot);
  }, [report]);

  const changes = { note, goal, snapshot };
  const dirty = note !== (report.dietitian_note ?? '') || goal !== (report.next_goal ?? '') || snapshot !== report.snapshot;
  const removeLine = (key: 'strengths' | 'improvements', line: string) =>
    setSnapshot((s) => ({ ...s, [key]: s[key].filter((x) => x !== line) }));

  const lines = (key: 'strengths' | 'improvements', title: string, empty: string) => (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      {snapshot[key].length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="space-y-1">
          {snapshot[key].map((line) => (
            <li key={line} className="flex items-start gap-2 rounded-lg bg-secondary/50 px-2.5 py-1.5 text-sm">
              <span className="flex-1 text-foreground">{line}</span>
              <button type="button" onClick={() => removeLine(key, line)} className="mt-0.5 rounded p-0.5 text-muted-foreground hover:text-destructive" aria-label="Bu satırı rapordan çıkar">
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Ölçümler ve uyum kayıtlardan hesaplandı
        {snapshot.adherence.averagePct !== null ? ` (ortalama uyum %${snapshot.adherence.averagePct})` : ''}; değiştirilemez. Danışana gitmesini istemediğiniz satırı ✕ ile çıkarabilirsiniz.
      </p>
      {lines('strengths', 'Güçlü yönler', 'Bu dönem için güçlü yön satırı yok.')}
      {lines('improvements', 'Gelişim alanı', 'Bu dönem için gelişim alanı satırı yok.')}
      <div className="space-y-1.5">
        <Label htmlFor={`note-${report.id}`}>Notunuz</Label>
        <Textarea id={`note-${report.id}`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={MAX_REPORT_NOTE} rows={4} placeholder="Danışanınıza bu dönemle ilgili söylemek istedikleriniz." />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`goal-${report.id}`}>Gelecek dönemin hedefi</Label>
        <Textarea id={`goal-${report.id}`} value={goal} onChange={(e) => setGoal(e.target.value)} maxLength={MAX_REPORT_GOAL} rows={2} placeholder="Örn. Ara öğünü haftada en az 5 gün atlamamak." />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => onSave(changes)} disabled={working || !dirty}>Taslağı kaydet</Button>
        <Button variant="outline" size="sm" onClick={() => onPreview(changes)} className="gap-1.5"><Eye className="h-4 w-4" /> Önizle</Button>
        <Button size="sm" onClick={() => onPublish(changes)} disabled={working} className="gap-1.5"><Send className="h-4 w-4" /> Yayımla</Button>
      </div>
    </div>
  );
};

export const ClientReports = ({ dietitianId, clientId }: Props) => {
  const { reports, available, loading, working, createDraft, saveDraft, publish, remove } = useProgressReports(dietitianId, clientId);
  const today = todayStr();
  const yesterday = addDays(today, -1);
  const { firstRecordDate, loaded: firstRecordLoaded } = useFirstRecordDate(clientId);
  const allStart = defaultPeriodStart(firstRecordDate, yesterday);
  const [start, setStart] = useState(allStart);
  const [end, setEnd] = useState(yesterday);
  const startTouched = useRef(false);

  // Rapor varsayılan olarak ilk kayıttan düne tüm dönemi kapsar; diyetisyen tarihi değiştirdiyse dokunulmaz
  useEffect(() => {
    if (firstRecordLoaded && !startTouched.current) setStart(allStart);
  }, [firstRecordLoaded, allStart]);

  const pickStart = (value: string) => {
    startTouched.current = true;
    setStart(value);
  };
  const coversAll = start === allStart && end === yesterday;
  const [preview, setPreview] = useState<{ snapshot: ReportSnapshot; note: string | null; goal: string | null; publishedAt: string | null } | null>(null);

  if (loading) {
    return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }
  if (!available) {
    return (
      <Card><CardContent className="pt-6 text-center text-sm text-muted-foreground">Raporlar şu an kullanılamıyor. Lütfen daha sonra tekrar deneyin.</CardContent></Card>
    );
  }

  const periodError = validatePeriod(start, end, today);
  const drafts = reports.filter((r) => !r.published_at);
  const published = reports.filter((r) => r.published_at);

  const publishDraft = async (report: ProgressReport, changes: { note: string; goal: string; snapshot: ReportSnapshot }) => {
    if (!window.confirm('Rapor yayımlanınca danışanınız görür ve içerik dondurulur; sonradan değiştirilemez. Yayımlansın mı?')) return;
    // Son düzenlemeler önce kaydedilir; kaydedilemezse yayımlanmaz
    if (await saveDraft(report.id, changes)) await publish(report.id);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="py-3"><CardTitle className="text-sm">Yeni rapor</CardTitle></CardHeader>
        <CardContent className="pt-0 space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <Label htmlFor="report-start" className="text-xs">Başlangıç</Label>
              <Input id="report-start" type="date" value={start} max={end} onChange={(e) => pickStart(e.target.value)} className="h-9 w-40" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="report-end" className="text-xs">Bitiş</Label>
              <Input id="report-end" type="date" value={end} max={today} onChange={(e) => setEnd(e.target.value)} className="h-9 w-40" />
            </div>
            <Button size="sm" onClick={() => createDraft(start, end)} disabled={working || !firstRecordLoaded || !!periodError} className="gap-1.5">
              {working ? <Loader2 className="h-4 w-4 animate-spin" /> : <FilePlus2 className="h-4 w-4" />}
              Taslak oluştur
            </Button>
          </div>
          {periodError && <p className="text-xs text-destructive">{periodError}</p>}
          <p className="text-xs text-muted-foreground">
            {coversAll
              ? (firstRecordDate ? 'Rapor danışanın ilk kaydından düne kadar tüm kayıtlara bakar. Daha dar bir dönem için tarihleri değiştirebilirsiniz.' : 'Danışanın henüz kaydı yok; son 30 gün seçildi.')
              : (
                <button type="button" className="underline underline-offset-2 hover:text-foreground" onClick={() => { startTouched.current = false; setStart(allStart); setEnd(yesterday); }}>
                  Tüm kayıtlara dön
                </button>
              )}
          </p>
        </CardContent>
      </Card>

      {drafts.map((r) => (
        <Card key={r.id} className="border-amber-500/40">
          <CardHeader className="py-3">
            <CardTitle className="text-sm flex items-center justify-between gap-2">
              <span>Taslak · {formatDateShort(r.period_start)} – {formatDateShort(r.period_end)}</span>
              <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" disabled={working} onClick={() => { if (window.confirm('Bu taslak silinsin mi?')) remove(r.id); }} aria-label="Taslağı sil">
                <Trash2 className="h-4 w-4" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <DraftEditor
              report={r}
              working={working}
              onSave={(changes) => saveDraft(r.id, changes)}
              onPublish={(changes) => publishDraft(r, changes)}
              onPreview={(changes) => setPreview({ snapshot: changes.snapshot, note: changes.note.trim() || null, goal: changes.goal.trim() || null, publishedAt: null })}
            />
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader className="py-3"><CardTitle className="text-sm">Yayımlanan raporlar</CardTitle></CardHeader>
        <CardContent className="pt-0">
          {published.length === 0 ? (
            <p className="text-sm text-muted-foreground">Henüz yayımlanmış rapor yok.</p>
          ) : (
            <ul className="divide-y divide-border">
              {published.map((r) => (
                <li key={r.id} className="flex items-center gap-2 py-2.5">
                  <button type="button" onClick={() => setPreview({ snapshot: r.snapshot, note: r.dietitian_note, goal: r.next_goal, publishedAt: r.published_at })} className="flex-1 min-w-0 text-left">
                    <span className="block text-sm font-medium text-foreground">{formatDateShort(r.period_start)} – {formatDateShort(r.period_end)}</span>
                    <span className="block text-xs text-muted-foreground">
                      {formatDateShort(r.published_at!.slice(0, 10))} tarihinde yayımlandı{r.snapshot.adherence.averagePct !== null ? ` · uyum %${r.snapshot.adherence.averagePct}` : ''}
                    </span>
                  </button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive" disabled={working} onClick={() => { if (window.confirm('Yayımlanmış rapor silinsin mi? Danışanınız da artık göremez.')) remove(r.id); }} aria-label="Raporu sil">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {preview && <ProgressReportOverlay {...preview} onClose={() => setPreview(null)} />}
    </div>
  );
};
