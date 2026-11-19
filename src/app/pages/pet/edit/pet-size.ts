import { SpeciesSizeEntity } from '../../../models/species.model';

/** 體型判定（species.md C-5）：只看啟用列，取 weightMin <= 體重中最大者；低於最小下限歸最小一級。 */
export function pickSize(sizes: SpeciesSizeEntity[], kilogram: number | null): SpeciesSizeEntity | null {
  if (kilogram === null) return null;
  const active = sizes.filter((s) => s.status === 'ACTIVE').sort((a, b) => b.weightMin - a.weightMin);
  return active.find((s) => s.weightMin <= kilogram) ?? active[active.length - 1] ?? null;
}
