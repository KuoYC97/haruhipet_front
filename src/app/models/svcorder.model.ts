import { FormBuilder, Validators } from '@angular/forms';
import { EXTRASVC_UNIT_LABELS, ExtrasvcUnit } from './extrasvc.model';
import { YesNo } from './pet.model';
import { StyleEntity, StyleItemEntity } from './style.model';

export type SvcorderStatus = 'OPEN' | 'COMPLETED' | 'CANCELLED';
export type SvcorderItemType = 'BASIC' | 'EXTRA' | 'VARIETYFEE' | 'HOMEVISIT' | 'ADHOC';
export type PayMethod = 'CASH' | 'TRANSFER' | 'LINEPAY';

/** 訂單帶出的毛孩摘要（唯讀，存檔以 petUid 為準） */
export interface SvcorderPetRef {
  pk: string;
  petId?: string;
  name: string;
  speciesUid: string;
  varietyUid?: string | null;
  member?: { pk?: string; name: string };
  species?: { pk?: string; name: string };
  variety?: { pk: string; name: string; fee?: number | null } | null;
}

/** 明細帶出的服務摘要（唯讀，存檔以各 uid 為準） */
export interface SvcorderSvcRef {
  pk: string;
  name: string;
  speciesUid?: string;
}

export interface SvcorderItemEntity {
  pk?: string;
  itemType: SvcorderItemType;
  basicsvcUid?: string | null;
  extrasvcUid?: string | null;
  varietyUid?: string | null;
  homevisitUid?: string | null;
  basicsvc?: SvcorderSvcRef | null;
  extrasvc?: SvcorderSvcRef | null;
  svcName: string;
  price: number | null;
  qty: number;
  unit?: ExtrasvcUnit | null;
  unitQty?: number | null;
}

export interface SvcorderStyleEntity {
  pk?: string;
  styleItemUid: string;
}

export interface SvcorderEntity {
  pk?: string;
  svcorderId?: string;
  appointmentUid?: string | null;
  appointment?: { pk: string; appointmentId: string; km?: number | null } | null;
  memberUid: string;
  member?: { pk?: string; name: string };
  petUid: string;
  pet?: SvcorderPetRef;
  orderDate: string;
  notifyTime?: string | null;
  isNew: YesNo;
  status: SvcorderStatus;
  totalAmount: number;
  discount: number;
  payMethod?: PayMethod | null;
  rmk?: string | null;
  items?: SvcorderItemEntity[];
  styles?: SvcorderStyleEntity[];
  createTime?: string;
  ver?: number;
}

export function svcorderFormGroup(fb: FormBuilder) {
  return fb.group({
    pk: [null as string | null],
    svcorderId: [null as string | null],
    appointmentUid: [null as string | null],
    appointment: [null as SvcorderEntity['appointment']],
    memberUid: [null as string | null],
    member: [null as SvcorderEntity['member'] | null],
    petUid: [null as string | null, Validators.required],
    pet: [null as SvcorderPetRef | null],
    orderDate: [null as string | null],
    notifyTime: [null as string | null],
    isNew: [null as YesNo | null, Validators.required],
    status: [null as SvcorderStatus | null],
    totalAmount: [0 as number | null],
    discount: [0 as number | null, Validators.min(0)],
    payMethod: [null as PayMethod | null],
    rmk: [null as string | null],
    items: fb.array([]),
    styles: [[] as SvcorderStyleEntity[]],
    ver: [null as number | null],
  });
}

/** 金額四捨五入到小數 2 位，避免浮點誤差（如 0.1 + 0.2） */
function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export interface SvcorderAmounts {
  /** 各列小計，單價空白者為 null */
  subtotals: (number | null)[];
  itemTotal: number;
  totalAmount: number;
}

/** C-8：各列小計、明細合計（單價空白以 0 計）、應收總額 = 合計 − 折扣 */
export function calcAmounts(
  items: Pick<SvcorderItemEntity, 'price' | 'qty'>[],
  discount: number | null,
): SvcorderAmounts {
  const subtotals = items.map((i) => (i.price == null ? null : round2(i.price * (i.qty ?? 0))));
  const itemTotal = round2(subtotals.reduce<number>((sum, s) => sum + (s ?? 0), 0));
  return { subtotals, itemTotal, totalAmount: round2(itemTotal - (discount ?? 0)) };
}

/**
 * C-6：新增明細後判斷是否自動加入品種加費；回傳應加入的列，不需加入時回傳 null。
 * 加入條件：剛新增的是基本服務、它是明細中唯一一筆基本服務（首次出現）、尚無品種加費、品種有設定加費。
 * `items` 為已含剛新增那筆的明細。名稱格式同後端存檔時的快照「品種加費（品種名）」。
 */
export function varietyFeeItem(
  items: Pick<SvcorderItemEntity, 'itemType'>[],
  addedType: SvcorderItemType,
  pet: SvcorderPetRef | null,
): SvcorderItemEntity | null {
  const variety = pet?.variety;
  if (addedType !== 'BASIC' || variety?.fee == null) return null;
  if (items.filter((i) => i.itemType === 'BASIC').length !== 1) return null;
  if (items.some((i) => i.itemType === 'VARIETYFEE')) return null;
  return {
    itemType: 'VARIETYFEE',
    varietyUid: variety.pk,
    svcName: `品種加費（${variety.name}）`,
    price: variety.fee,
    qty: 1,
  };
}

/** 造型分頁的一個部位：要顯示的選項已過濾、排序 */
export interface StyleSection {
  /** 部位 pk，作為造型勾選的 key */
  key: string;
  style: StyleEntity;
  items: StyleItemEntity[];
}

const bySeq = (a: { seq: number }, b: { seq: number }) => a.seq - b.seq;

/**
 * 造型分頁要顯示的部位與選項（style.md C-7）：
 * 同物種、啟用的部位依 seq 排序，選項只列啟用的、依 seq 排序，另加訂單已選的選項（即使已停用）；
 * 停用部位只在訂單選過其選項時顯示，且只列已選的選項（部位停用時選項不可再選）；沒有 pk 的部位略過。
 */
export function visibleStyles(styles: StyleEntity[], speciesUid: string | null, selected: string[]): StyleSection[] {
  const isSelected = (item: StyleItemEntity) => !!item.pk && selected.includes(item.pk);
  return styles
    .flatMap((style) => (style.pk && style.speciesUid === speciesUid ? [{ key: style.pk, style }] : []))
    .map(({ key, style }) => {
      const active = style.status === 'ACTIVE';
      const items = (style.items ?? []).filter((i) => isSelected(i) || (active && i.status === 'ACTIVE')).sort(bySeq);
      return { key, style, items, active };
    })
    .filter((section) => section.active || section.items.length > 0)
    .sort((a, b) => bySeq(a.style, b.style))
    .map(({ key, style, items }) => ({ key, style, items }));
}

/** 造型分頁的勾選：key 為部位 pk；單選部位為選項 pk 或 null，複選部位為選項 pk 陣列 */
export type StyleSelection = Record<string, string | string[] | null>;

/** styles 陣列 → 各部位的勾選 */
export function fromStyleRows(rows: SvcorderStyleEntity[], sections: StyleSection[]): StyleSelection {
  const chosen = new Set(rows.map((r) => r.styleItemUid));
  const selection: StyleSelection = {};
  for (const { key, style, items } of sections) {
    const picked = items.map((i) => i.pk).filter((pk): pk is string => !!pk && chosen.has(pk));
    selection[key] = style.isMulti === 'Y' ? picked : (picked[0] ?? null);
  }
  return selection;
}

/** 各部位的勾選 → styles 陣列（每個選項一列）；已存在的選項沿用原列的 pk */
export function toStyleRows(selection: StyleSelection, existing: SvcorderStyleEntity[]): SvcorderStyleEntity[] {
  const pkOf = new Map(existing.map((r) => [r.styleItemUid, r.pk]));
  return Object.values(selection)
    .flatMap((value) => (Array.isArray(value) ? value : value ? [value] : []))
    .map((styleItemUid) => {
      const pk = pkOf.get(styleItemUid);
      return pk ? { pk, styleItemUid } : { styleItemUid };
    });
}

export const PAY_METHOD_LABEL: Record<PayMethod, string> = { CASH: '現金', TRANSFER: '轉帳', LINEPAY: 'LINE Pay' };

export const ITEM_TYPE_LABEL: Record<SvcorderItemType, string> = {
  BASIC: '基本服務',
  EXTRA: '加價服務',
  VARIETYFEE: '品種加費',
  HOMEVISIT: '到府費',
  ADHOC: '臨時費用',
};

/** 明細預設排序依此順序（D-2 服務明細 Grid） */
export const ITEM_TYPE_ORDER: SvcorderItemType[] = ['BASIC', 'EXTRA', 'VARIETYFEE', 'HOMEVISIT', 'ADHOC'];

/** 明細數量旁的計價單位：分鐘、小時顯示「每 N 單位」，部位只顯示「部位」，固定價（unit 為空）為空字串 */
export function itemUnitLabel(unit: ExtrasvcUnit | null | undefined, unitQty: number | null | undefined): string {
  if (!unit) return '';
  if (unit === 'PART') return EXTRASVC_UNIT_LABELS.PART;
  if (unitQty == null) return EXTRASVC_UNIT_LABELS[unit];
  return `每 ${unitQty} ${EXTRASVC_UNIT_LABELS[unit]}`;
}

/** C-2：狀態顯示；OPEN 依 notifyTime 分服務中／待取件 */
export function svcorderStatusLabel(
  status: SvcorderStatus | null | undefined,
  notifyTime: string | null | undefined,
): string {
  if (status === 'OPEN') return notifyTime ? '待取件' : '服務中';
  if (status === 'COMPLETED') return '已結帳';
  if (status === 'CANCELLED') return '取消';
  return '';
}

/** ISO 日期時間（後端 LocalDateTime）→ "yyyy-MM-dd HH:mm" 或 "HH:mm" */
export function formatDateTime(value: string | null | undefined, timeOnly = false): string {
  if (!value) return '';
  const date = value.slice(0, 10);
  const time = value.slice(11, 16);
  return timeOnly ? time : `${date} ${time}`;
}

/** ISO 日期（後端 LocalDate）→ "yyyy/MM/dd" */
export function formatDate(value: string | null | undefined): string {
  return value ? value.slice(0, 10).replaceAll('-', '/') : '';
}

/** 服務訂單列表的一列（GraphQL `svcorders`），訂單查詢頁、會員「消費紀錄」與毛孩「美容紀錄」頁籤共用 */
export interface SvcorderRow {
  pk: string;
  svcorderId: string;
  orderDate: string;
  status: SvcorderStatus;
  notifyTime: string | null;
  totalAmount: number | null;
  createTime: string;
  isNew: string;
  payMethod: PayMethod | null;
  appointment: { pk: string; appointmentId: string } | null;
  pet: { pk: string; name: string } | null;
  member: { pk: string; name: string } | null;
}

/** 列出指定毛孩或會員的訂單，排除取消（pet.md C-10、member.md C-7） */
export function svcorderHistoryArgs(field: 'petUid' | 'memberUid', pk: string): Record<string, unknown> {
  return {
    filters: [
      { field, op: 'EQ', value: pk },
      { field: 'status', op: 'NE', value: 'CANCELLED' },
    ],
  };
}
