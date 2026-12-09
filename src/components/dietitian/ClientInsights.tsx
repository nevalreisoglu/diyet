import { useMemo, useState } from 'react';
import { ChevronDown, Loader2, RefreshCw, Sparkles, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useClientBrief } from '@/hooks/useClientBrief';
import { useClientInsights } from '@/hooks/useClientInsights';
import { ClientVoice, useClientVoice } from '@/hooks/useClientVoice';
import { describeCheckin, describeIntake, selfReportInsight, voiceLinesForBrief } from '@/lib/clientVoice';
import type { MealLabels } from '@/types/nutrition';
import { Insight, InsightSeverity, INSIGHT_WINDOW_DAYS, sortInsights } from '@/lib/clientInsights';
import { formatDateLong, formatDateShort, todayStr } from '@/lib/dates';

interface Props {
  clientId: string;
}

const severityStyle: Record<InsightSeverity, { dot: string; label: string }> = {
  high: { dot: 'bg-red-500', label: 'Öncelikli' },
  medium: { dot: 'bg-amber-500', label: 'Dikkat' },
  low: { dot: 'bg-muted-foreground/50', label: 'Bilgi' },
  positive: { dot: 'bg-green-500', label: 'Güçlü yön' },
};

const InsightCard = ({ insight }: { insight: Insight }) => {
  const [open, setOpen] = useState(false);
  const style = severityStyle[insight.severity];
  const hasEvidence = insight.evidence.length > 0;
  return (
    <Card>
      <CardContent className="p-0">
        <button
          type="button"
          onClick={() => hasEvidence && setOpen((v) => !v)}
          aria-expanded={hasEvidence ? open : undefined}
          className="w-full flex items-start gap-3 p-4 text-left"
        >
          <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${style.dot}`} aria-hidden />
          <span className="flex-1 space-y-1">
            <span className="block text-[11px] font-medium text-muted-foreground">{style.label}</span>
            <span className="block text-sm text-foreground">{insight.text}</span>
          </span>
          {hasEvidence && <ChevronDown className={`mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />}
        </button>
        {open && (
          <ul className="border-t border-border px-4 py-3 space-y-1.5">
            <li className="text-[11px] font-medium text-muted-foreground">Dayanak günler ({insight.evidence.length})</li>
            {insight.evidence.map((e, i) => (
              <li key={`${e.date}-${i}`} className="flex items-baseline justify-between gap-3 text-xs">
                <span className="text-foreground capitalize shrink-0">{formatDateLong(e.date)}</span>
                <span className="text-muted-foreground text-right">{e.detail}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};

// Görüşme öncesi özet: örüntü cümleleri ve son ölçümlerden yapay zekâyla yazılır, günde en fazla bir kez
const BriefCard = ({ clientId, insights, about }: { clientId: string; insights: Insight[]; about: string[] }) => {
  const { brief, loading, generating, generate } = useClientBrief(clientId);
  if (loading) return null;
  const isToday = brief?.brief_date === todayStr();
  return (
    <Card className="border-primary/30">
      <CardContent className="pt-4 space-y-3">
        {brief && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5" /> Görüşme özeti · <span className="capitalize">{formatDateLong(brief.brief_date)}</span>
            </p>
            <p className="text-sm text-foreground">{brief.brief}</p>
            {brief.questions.length > 0 && (
              <div className="space-y-1">
                <p className="text-[11px] font-medium text-muted-foreground">Sorabileceğiniz sorular</p>
                <ul className="list-disc pl-5 space-y-1">
                  {brief.questions.map((q) => <li key={q} className="text-sm text-foreground">{q}</li>)}
                </ul>
              </div>
            )}
          </div>
        )}
        {!isToday && (
          <div className="space-y-1.5">
            <Button size="sm" onClick={() => generate(insights, about)} disabled={generating} className="gap-2">
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {brief ? 'Bugünün özetini hazırla' : 'Görüşme özeti hazırla'}
            </Button>
            <p className="text-[11px] text-muted-foreground">Aşağıdaki örüntülerden, danışanın yanıtlarından ve son ölçümlerden yazılır; günde bir kez üretilir. Yalnızca siz görürsünüz.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Danışanın kendi ağzından: tanışma formu yanıtları ve haftalık "en zorlandığım öğün" zaman çizgisi
const VoiceCard = ({ voice, mealLabels }: { voice: ClientVoice; mealLabels: MealLabels }) => {
  const about = describeIntake(voice.answers);
  return (
    <Card>
      <CardContent className="pt-4 space-y-4">
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground flex items-center gap-1"><UserRound className="h-3.5 w-3.5" /> Danışan hakkında</p>
          {about.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {voice.intakeSeen ? 'Danışan tanışma formunu boş bıraktı.' : 'Danışan tanışma formunu henüz doldurmadı.'}
            </p>
          ) : (
            <dl className="space-y-1.5">
              {about.map((a) => (
                <div key={a.id} className="text-sm">
                  <dt className="inline text-muted-foreground">{a.label}: </dt>
                  <dd className="inline text-foreground">{a.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Haftalık yanıtlar: "En zorlandığın öğün hangisiydi?"</p>
          {voice.checkins.length === 0 ? (
            <p className="text-sm text-muted-foreground">Henüz haftalık yanıt yok.</p>
          ) : (
            <ul className="space-y-1.5">
              {voice.checkins.map((c) => (
                <li key={c.week_start} className="flex items-baseline justify-between gap-3 text-xs">
                  <span className="text-foreground shrink-0">{formatDateShort(c.week_start)} haftası</span>
                  <span className={`text-right ${c.hardest_meal ? 'text-foreground' : 'text-muted-foreground'}`}>{describeCheckin(c, mealLabels)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export const ClientInsights = ({ clientId }: Props) => {
  const { result, mealLabels, loading, error, refetch } = useClientInsights(clientId);
  const { voice } = useClientVoice(clientId);

  // Danışanın söylediği ile kayıtların gösterdiği tek cümlede birleştirilir
  const insights = useMemo(() => {
    if (!result || result.status !== 'ok') return [];
    const selfReport = voice ? selfReportInsight(result.insights, voice.checkins, todayStr(), mealLabels) : null;
    return selfReport ? sortInsights([selfReport, ...result.insights]) : result.insights;
  }, [result, voice, mealLabels]);

  if (loading) {
    return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }

  if (error || !result) {
    return (
      <Card>
        <CardContent className="pt-6 space-y-3 text-center">
          <p className="text-sm text-muted-foreground">Örüntüler yüklenemedi.</p>
          <Button variant="outline" size="sm" onClick={refetch} className="gap-2"><RefreshCw className="h-4 w-4" /> Tekrar dene</Button>
        </CardContent>
      </Card>
    );
  }

  if (result.status === 'insufficient') {
    return (
      <div className="space-y-3">
        <Card>
          <CardContent className="pt-6 space-y-1 text-center">
            <p className="text-sm font-medium text-foreground">Henüz yeterli kayıt yok</p>
            <p className="text-sm text-muted-foreground">
              Örüntüler için son {INSIGHT_WINDOW_DAYS} günde en az {result.requiredDays} kayıtlı gün gerekiyor; şu an {result.loggedDays} gün var.
            </p>
          </CardContent>
        </Card>
        {voice && <VoiceCard voice={voice} mealLabels={mealLabels} />}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <BriefCard
        clientId={clientId}
        insights={insights}
        about={voice ? voiceLinesForBrief(voice.answers, voice.checkins, todayStr(), mealLabels) : []}
      />
      <p className="text-xs text-muted-foreground">
        Son {INSIGHT_WINDOW_DAYS} günün kayıtlarından çıkarıldı. Karta dokununca dayanak günler açılır. Saatler yeme saati değil, kayıt saatidir.
      </p>
      {insights.map((insight) => <InsightCard key={insight.kind} insight={insight} />)}
      {voice && <VoiceCard voice={voice} mealLabels={mealLabels} />}
    </div>
  );
};
