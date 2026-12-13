import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Beef, Dumbbell } from 'lucide-react';
import { MACROS, Macros, formatMacros } from '@/lib/macros';

interface DayData {
  date: string;
  totalCalories: number;
  macros: Macros;
  totalExercise: number;
}

interface WeeklyChartsProps {
  data: DayData[];
}

export const WeeklyCharts = ({ data }: WeeklyChartsProps) => {
  // Take last 7 days and reverse for chronological order
  const weekData = data.slice(0, 7).reverse().map((day) => ({
    ...day,
    protein: Math.round(day.macros.protein),
    carbs: Math.round(day.macros.carbs),
    fat: Math.round(day.macros.fat),
    dayLabel: new Date(day.date).toLocaleDateString('tr-TR', { weekday: 'short' }),
  }));

  // Ortalama yalnızca kayıt girilen günler üzerinden alınır
  const loggedDays = weekData.filter((d) => d.totalCalories > 0 || d.protein + d.carbs + d.fat > 0);
  const avg = (pick: (d: (typeof weekData)[number]) => number) =>
    loggedDays.length ? loggedDays.reduce((sum, d) => sum + pick(d), 0) / loggedDays.length : 0;
  const avgMacros = { protein: avg((d) => d.protein), carbs: avg((d) => d.carbs), fat: avg((d) => d.fat) };
  const avgCalories = Math.round(avg((d) => d.totalCalories));
  const totalExercise = weekData.reduce((sum, d) => sum + d.totalExercise, 0);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {/* Makro grafiği */}
      <Card className="glass-card">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Beef className="h-5 w-5 text-primary" />
            Haftalık Makrolar
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Ortalama: <span className="font-medium text-foreground">{formatMacros(avgMacros)}</span>
            <span className="text-xs text-muted-foreground/70"> · {avgCalories} kcal</span>
          </p>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis 
                  dataKey="dayLabel" 
                  axisLine={false} 
                  tickLine={false}
                  tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false}
                  tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                  width={40}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                  labelStyle={{ color: 'hsl(var(--foreground))' }}
                  formatter={(value: number, name: string) => [`${value} g`, name]}
                />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                {MACROS.map((m, i) => (
                  <Bar
                    key={m.key}
                    dataKey={m.key}
                    name={m.label}
                    stackId="macros"
                    fill={m.color}
                    radius={i === MACROS.length - 1 ? [4, 4, 0, 0] : undefined}
                    maxBarSize={40}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Exercise Chart */}
      <Card className="glass-card">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Dumbbell className="h-5 w-5 text-green-500" />
            Haftalık Spor
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Toplam: <span className="font-medium text-foreground">{totalExercise} dk</span>
          </p>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis 
                  dataKey="dayLabel" 
                  axisLine={false} 
                  tickLine={false}
                  tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false}
                  tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                  width={40}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                  labelStyle={{ color: 'hsl(var(--foreground))' }}
                  formatter={(value: number) => [`${value} dk`, 'Spor']}
                />
                <Bar 
                  dataKey="totalExercise" 
                  fill="#22c55e" 
                  radius={[4, 4, 0, 0]}
                  maxBarSize={40}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
