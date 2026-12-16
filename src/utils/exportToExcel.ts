import { todayStr } from '@/lib/dates';
import * as XLSX from 'xlsx';
import { mealTypeLabels, MealType } from '@/types/nutrition';
import { Macros, round1 } from '@/lib/macros';

interface DayData {
  date: string;
  totalCalories: number;
  targetCalories: number;
  macros: Macros;
  totalWater: number;
  targetWater: number;
  totalExercise: number;
  meals: {
    type: MealType;
    calories: number;
    foods: { id: string; name: string; calories: number; protein: number | null; carbs: number | null; fat: number | null }[];
  }[];
}

export const exportHistoryToExcel = (history: DayData[]) => {
  // Summary sheet
  const summaryRows = history.map((day) => ({
    'Tarih': day.date,
    'Protein (g)': round1(day.macros.protein),
    'Karbonhidrat (g)': round1(day.macros.carbs),
    'Yağ (g)': round1(day.macros.fat),
    'Toplam Kalori (kcal)': day.totalCalories,
    'Hedef Kalori (kcal)': day.targetCalories,
    'Su Tüketimi (ml)': day.totalWater,
    'Hedef Su (ml)': day.targetWater,
    'Egzersiz (dk)': day.totalExercise,
  }));

  // Detail sheet — one row per food item
  const detailRows: Record<string, string | number>[] = [];
  history.forEach((day) => {
    day.meals.forEach((meal) => {
      meal.foods.forEach((food) => {
        detailRows.push({
          'Tarih': day.date,
          'Öğün': mealTypeLabels[meal.type],
          'Yiyecek': food.name,
          'Protein (g)': food.protein ?? '',
          'Karbonhidrat (g)': food.carbs ?? '',
          'Yağ (g)': food.fat ?? '',
          'Kalori (kcal)': food.calories,
        });
      });
    });
  });

  const wb = XLSX.utils.book_new();

  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  wsSummary['!cols'] = [
    { wch: 12 }, { wch: 12 }, { wch: 16 }, { wch: 10 }, { wch: 18 }, { wch: 18 }, { wch: 16 }, { wch: 14 }, { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Günlük Özet');

  const wsDetail = XLSX.utils.json_to_sheet(detailRows);
  wsDetail['!cols'] = [{ wch: 12 }, { wch: 14 }, { wch: 28 }, { wch: 12 }, { wch: 16 }, { wch: 10 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, wsDetail, 'Yiyecek Detay');

  const today = todayStr();
  XLSX.writeFile(wb, `beslenme-gecmisi-${today}.xlsx`);
};
