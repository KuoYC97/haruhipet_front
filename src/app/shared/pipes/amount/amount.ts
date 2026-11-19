import { Pipe, PipeTransform } from '@angular/core';

/**
 * 金額格式化：千分位、固定小數位數。空值、空字串、非數字一律回傳空字串。
 * 供 AG Grid 的 `valueFormatter` 等非模板場合直接呼叫。
 *
 * @param value 金額數值（亦接受數字字串）
 * @param decimals 小數位數，預設 2
 */
export function formatAmount(value: number | string | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || value === '') return '';
  const num = Number(value);
  if (!Number.isFinite(num)) return '';
  return num.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

/**
 * 金額格式化 Pipe (Amount Pipe)
 *
 * 在模板顯示金額：千分位、預設小數 2 位，null／undefined 顯示空白。
 * AG Grid 欄位請改用 `formatAmount()`，兩者規則相同。
 *
 * @example
 * ```html
 * <span>{{ order.total | amount }}</span>
 * <span>{{ weight | amount: 1 }}</span>
 * ```
 *
 * ```typescript
 * // AG Grid 欄位
 * { field: 'fee', headerName: '加價金額', type: 'rightAligned',
 *   valueFormatter: (p) => formatAmount(p.value) }
 * ```
 */
@Pipe({ name: 'amount', standalone: true })
export class AmountPipe implements PipeTransform {
  transform(value: number | string | null | undefined, decimals = 2): string {
    return formatAmount(value, decimals);
  }
}
