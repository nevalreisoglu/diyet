import type { ReactNode } from 'react';
import { MACROS, Macros, MacroTargets } from '@/lib/macros';

interface MacroProgressProps {
  current: Macros;
  targets: MacroTargets;
  /** Kalori ikinci planda, küçük bir satır olarak gösterilir */
  calories: number;
  targetCalories?: number | null;
  /** Makro değeri olmayan (yalnızca kalorisi girilmiş) kayıt sayısı */
  missing?: number;
  title?: string;
  subtitle?: string;
  /** Başlığın sağında gösterilecek eylem (örn. hedefleri düzenle) */
  action?: ReactNode;
  /** Hedef yokken gösterilecek yönlendirme */
  emptyHint?: ReactNode;
}

export const MacroProgress = ({ current, targets, calories, targetCalories, missing = 0, title = 'Günlük Makrolar', subtitle, action, emptyHint }: MacroProgressProps) => {
  const hasTarget = MACROS.some((m) => targets[m.key]);

  return (
    <div className="relative bg-card rounded-2xl p-6 shadow-card animate-fade-in overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-accent/5 rounded-full translate-y-1/2 -translate-x-1/2" />

      <div className="relative">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">{title}</h2>
            {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
          </div>
          {action}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {MACROS.map((m) => {
            const value = Math.round(current[m.key]);
            const target = targets[m.key];
            const pct = target ? Math.min((current[m.key] / target) * 100, 100) : 0;
            const over = target ? value - target : 0;
            return (
              <div key={m.key}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">{m.label}</span>
                  <span className="tabular-nums">
                    <span className="text-2xl font-bold text-foreground">{value}</span>
                    <span className="text-sm text-muted-foreground">{target ? ` / ${target} g` : ' g'}</span>
                  </span>
                </div>
                <div
                  className="h-3 bg-secondary rounded-full overflow-hidden mt-1.5"
                  role="progressbar"
                  aria-label={m.label}
                  aria-valuenow={value}
                  aria-valuemin={0}
                  aria-valuemax={target ?? undefined}
                >
                  <div className="h-full rounded-full transition-all duration-1000 ease-out" style={{ width: `${pct}%`, backgroundColor: m.color }} />
                </div>
                <p className={`text-xs mt-1 ${over > 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
                  {!target ? 'hedef yok' : over > 0 ? `${over} g fazla` : `${target - value} g kaldı`}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>
            Kalori: {calories}{targetCalories ? ` / ${targetCalories}` : ''} kcal
          </span>
          {missing > 0 && <span>{missing} kayıtta makro değeri yok</span>}
          {!hasTarget && emptyHint}
        </div>
      </div>
    </div>
  );
};
