import { Info, Loader2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useMetabolicProfile } from '@/hooks/useMetabolicProfile';
import { MetabolicProfileCard } from '@/components/metabolic/MetabolicProfileCard';
import { MetabolicScoreCard } from '@/components/metabolic/MetabolicScoreCard';
import { WhatIfSimulator } from '@/components/metabolic/WhatIfSimulator';
import { MetabolicInsights } from '@/components/metabolic/MetabolicInsights';
import { WeightForecast } from '@/components/WeightForecast';

interface Props {
  clientId: string;
}

// Danışanın kendi "Metabolik" sayfasındaki ekranların diyetisyen tarafındaki karşılığı
export const ClientMetabolic = ({ clientId }: Props) => {
  const { profile, recentMetrics, loading } = useMetabolicProfile(clientId);

  if (loading) {
    return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }

  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2 rounded-lg border border-border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Danışanın kendi Metabolik sayfasında gördüğü ekranlar. Metinler danışana hitaben yazılmıştır; veriler danışanın son 14 günlük kayıtlarına ve ölçümlerine dayanır.
      </p>
      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 sm:grid-cols-5 h-auto">
          <TabsTrigger value="profile">Profil</TabsTrigger>
          <TabsTrigger value="score">Skor</TabsTrigger>
          <TabsTrigger value="whatif">What-If</TabsTrigger>
          <TabsTrigger value="insights">Analiz</TabsTrigger>
          <TabsTrigger value="forecast">Tahmin</TabsTrigger>
        </TabsList>
        <TabsContent value="profile">
          <MetabolicProfileCard profile={profile} readOnly />
        </TabsContent>
        <TabsContent value="score">
          <MetabolicScoreCard profile={profile} recentMetrics={recentMetrics} />
        </TabsContent>
        <TabsContent value="whatif">
          <WhatIfSimulator profile={profile} recentMetrics={recentMetrics} userId={clientId} />
        </TabsContent>
        <TabsContent value="insights">
          <MetabolicInsights profile={profile} recentMetrics={recentMetrics} />
        </TabsContent>
        <TabsContent value="forecast">
          <WeightForecast userId={clientId} />
        </TabsContent>
      </Tabs>
    </div>
  );
};
