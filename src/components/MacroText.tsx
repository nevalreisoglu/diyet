import { formatMacros, hasMacros, WithMacros } from '@/lib/macros';

interface MacroTextProps {
  /** Makroları taşıyan satır ya da toplam */
  macros: WithMacros;
  calories?: number | null;
  /** stacked: makro üstte, kalori altında küçük; inline: tek satır */
  layout?: 'stacked' | 'inline';
  className?: string;
}

/** Makrolar önde, kalori küçük ve soluk: uygulamadaki tüm satır ve toplamlarda aynı görünüm */
export const MacroText = ({ macros, calories, layout = 'stacked', className = '' }: MacroTextProps) => {
  const known = hasMacros(macros);
  const kcal = calories ? `${calories} kcal` : null;
  if (!known && !kcal) return null;
  if (layout === 'inline') {
    return (
      <span className={`tabular-nums ${className}`}>
        {known && <span className="text-foreground/80">{formatMacros(macros)}</span>}
        {known && kcal && <span className="text-muted-foreground/70"> · </span>}
        {kcal && <span className="text-[11px] text-muted-foreground/70">{kcal}</span>}
      </span>
    );
  }
  return (
    <span className={`block text-right shrink-0 tabular-nums leading-tight ${className}`}>
      {known && <span className="block text-xs text-foreground/80">{formatMacros(macros)}</span>}
      {kcal && <span className="block text-[10px] text-muted-foreground/70">{kcal}</span>}
    </span>
  );
};
