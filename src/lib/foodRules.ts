// Beslenme rehberi: yasak / sınırlı / serbest besin listeleri ve danışan notu.
// Veritabanında JSON olarak saklanır; burada temizleme ve birleştirme kuralları bulunur.

export type FoodRuleKind = 'forbidden' | 'limited' | 'free';

export interface FoodRule {
  kind: FoodRuleKind;
  name: string;
  note?: string;
}

export interface ClientGuide {
  rules: FoodRule[];
  note: string;
}

export const EMPTY_GUIDE: ClientGuide = { rules: [], note: '' };

// En kısıtlayıcıdan en serbeste; birleştirmede önce gelen kazanır
export const FOOD_RULE_KINDS: { kind: FoodRuleKind; label: string; hint: string }[] = [
  { kind: 'forbidden', label: 'Yasak', hint: 'Tüketilmemesi gerekenler' },
  { kind: 'limited', label: 'Sınırlı', hint: 'Ölçülü tüketilecekler' },
  { kind: 'free', label: 'Serbest', hint: 'Rahatça tüketilebilenler' },
];

export const MAX_FOOD_RULES = 80;
export const MAX_RULE_NAME = 80;
export const MAX_RULE_NOTE = 160;
export const MAX_GUIDE_NOTE = 4000;

const KINDS = FOOD_RULE_KINDS.map((k) => k.kind);
const strictness = (kind: FoodRuleKind) => KINDS.indexOf(kind);
const normalize = (s: string) => s.trim().toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ');

// Veritabanından ya da içerik dosyasından gelen ham değeri güvenli bir listeye çevirir
export const parseFoodRules = (raw: unknown): FoodRule[] => {
  if (!Array.isArray(raw)) return [];
  const rules: FoodRule[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const { kind, name, note } = entry as Record<string, unknown>;
    if (typeof name !== 'string' || !name.trim() || !KINDS.includes(kind as FoodRuleKind)) continue;
    const cleanNote = typeof note === 'string' ? note.trim().slice(0, MAX_RULE_NOTE) : '';
    rules.push({ kind: kind as FoodRuleKind, name: name.trim().slice(0, MAX_RULE_NAME), ...(cleanNote ? { note: cleanNote } : {}) });
  }
  return rules.slice(0, MAX_FOOD_RULES);
};

// Yeni kuralları mevcut listeye ekler. Aynı besin iki listede de varsa en kısıtlayıcı olan geçerlidir
// (Yasak > Sınırlı > Serbest); mevcut satırlar silinmez, sıraları korunur.
export const mergeFoodRules = (current: FoodRule[], incoming: FoodRule[]): FoodRule[] => {
  const merged = current.map((r) => ({ ...r }));
  const indexByName = new Map(merged.map((r, i) => [normalize(r.name), i]));
  for (const rule of incoming) {
    const key = normalize(rule.name);
    const at = indexByName.get(key);
    if (at === undefined) {
      indexByName.set(key, merged.length);
      merged.push({ ...rule });
      continue;
    }
    const existing = merged[at];
    if (strictness(rule.kind) < strictness(existing.kind)) existing.kind = rule.kind;
    if (!existing.note && rule.note) existing.note = rule.note;
  }
  return merged.slice(0, MAX_FOOD_RULES);
};

// Notları alt alta ekler; zaten yazılı olan satır ikinci kez eklenmez
export const mergeNotes = (current: string, incoming: string): string => {
  const lines = current.split('\n').map((l) => l.trim()).filter(Boolean);
  const seen = new Set(lines.map(normalize));
  for (const line of incoming.split('\n').map((l) => l.trim()).filter(Boolean)) {
    if (seen.has(normalize(line))) continue;
    seen.add(normalize(line));
    lines.push(line);
  }
  return lines.join('\n').slice(0, MAX_GUIDE_NOTE);
};

export const mergeGuides = (current: ClientGuide, incoming: ClientGuide): ClientGuide => ({
  rules: mergeFoodRules(current.rules, incoming.rules),
  note: mergeNotes(current.note, incoming.note),
});

export const isEmptyGuide = (guide: ClientGuide) => guide.rules.length === 0 && !guide.note.trim();

export const rulesOfKind = (rules: FoodRule[], kind: FoodRuleKind) => rules.filter((r) => r.kind === kind);
