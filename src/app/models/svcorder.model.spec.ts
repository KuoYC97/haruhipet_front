import { StyleEntity, StyleItemEntity } from './style.model';
import {
  SvcorderItemEntity,
  SvcorderPetRef,
  calcAmounts,
  formatDate,
  fromStyleRows,
  itemUnitLabel,
  toStyleRows,
  varietyFeeItem,
  visibleStyles,
} from './svcorder.model';

function item(
  price: number | null,
  qty: number,
  itemType: SvcorderItemEntity['itemType'] = 'BASIC',
): SvcorderItemEntity {
  return { itemType, svcName: '測試', price, qty };
}

describe('calcAmounts（C-8 金額）', () => {
  it('小計 = 單價 × 數量；單價空白時小計空白、合計以 0 計；應收 = 合計 − 折扣', () => {
    const result = calcAmounts([item(800, 1), item(null, 2), item(150, 1.5)], 100);

    expect(result.subtotals).toEqual([800, null, 225]);
    expect(result.itemTotal).toBe(1025);
    expect(result.totalAmount).toBe(925);
  });
});

describe('calcAmounts 浮點誤差', () => {
  it('金額四捨五入到小數 2 位（0.1 × 3 不會變成 0.30000000000000004）', () => {
    expect(calcAmounts([item(0.1, 3)], 0).itemTotal).toBe(0.3);
  });
});

describe('varietyFeeItem（C-6 品種加費）', () => {
  const pet: SvcorderPetRef = {
    pk: 'pet-1',
    name: '阿寶',
    speciesUid: 'dog',
    varietyUid: 'v-1',
    variety: { pk: 'v-1', name: '貴賓', fee: 200 },
  };

  it('明細首次出現基本服務、且品種有加費時，回傳一筆品種加費（單價 = 加費、數量 1）', () => {
    expect(varietyFeeItem([item(800, 1, 'BASIC')], 'BASIC', pet)).toEqual({
      itemType: 'VARIETYFEE',
      varietyUid: 'v-1',
      svcName: '品種加費（貴賓）',
      price: 200,
      qty: 1,
    });
  });

  it.each([
    ['已有一筆品種加費', [item(800, 1, 'BASIC'), item(200, 1, 'VARIETYFEE')], 'BASIC'],
    ['不是首次出現基本服務（已有另一筆）', [item(800, 1, 'BASIC'), item(600, 1, 'BASIC')], 'BASIC'],
    ['新增的不是基本服務', [item(800, 1, 'BASIC'), item(150, 1, 'EXTRA')], 'EXTRA'],
  ] as const)('%s時不加', (_label, items, added) => {
    expect(varietyFeeItem([...items], added, pet)).toBeNull();
  });

  it('品種沒有設定加費時不加', () => {
    expect(
      varietyFeeItem([item(800, 1, 'BASIC')], 'BASIC', { ...pet, variety: { pk: 'v-2', name: '米克斯', fee: null } }),
    ).toBeNull();
  });
});

describe('visibleStyles（造型分頁，style.md C-7）', () => {
  function opt(pk: string, seq: number, status: StyleItemEntity['status'] = 'ACTIVE'): StyleItemEntity {
    return { pk, name: pk, seq, status };
  }
  function part(
    pk: string,
    speciesUid: string,
    seq: number,
    items: StyleItemEntity[],
    status: StyleEntity['status'] = 'ACTIVE',
  ): StyleEntity {
    return { pk, speciesUid, name: pk, isMulti: 'N', seq, status, items };
  }
  const shape = (sections: ReturnType<typeof visibleStyles>) => sections.map((s) => [s.key, s.items.map((i) => i.pk)]);

  it('只列同物種、啟用的部位，依 seq 排序；選項只列啟用的，依 seq 排序', () => {
    const styles = [
      part('頭部', 'dog', 2, [opt('圓頭', 2), opt('方頭', 1), opt('舊款', 0, 'INACTIVE')]),
      part('長度', 'dog', 1, [opt('3mm', 1)]),
      part('貓部位', 'cat', 0, [opt('貓款', 1)]),
      part('停用部位', 'dog', 3, [opt('x', 1)], 'INACTIVE'),
    ];

    expect(shape(visibleStyles(styles, 'dog', []))).toEqual([
      ['長度', ['3mm']],
      ['頭部', ['方頭', '圓頭']],
    ]);
  });

  it('部位停用但訂單已選過其選項時仍顯示，只列已選的選項；啟用部位中已選的停用選項也列出', () => {
    const styles = [
      part('頭部', 'dog', 1, [opt('圓頭', 1), opt('舊款', 2, 'INACTIVE')]),
      part('停用部位', 'dog', 2, [opt('a', 1), opt('b', 2)], 'INACTIVE'),
      part('沒選過的停用部位', 'dog', 3, [opt('c', 1)], 'INACTIVE'),
    ];

    expect(shape(visibleStyles(styles, 'dog', ['舊款', 'b']))).toEqual([
      ['頭部', ['圓頭', '舊款']],
      ['停用部位', ['b']],
    ]);
  });
});

describe('fromStyleRows／toStyleRows（造型勾選 ↔ styles 陣列）', () => {
  const sections = [
    {
      key: 'len',
      style: { pk: 'len', speciesUid: 'dog', name: '長度', isMulti: 'N', seq: 1, status: 'ACTIVE' },
      items: [
        { pk: '3mm', name: '3mm', seq: 1, status: 'ACTIVE' },
        { pk: '5mm', name: '5mm', seq: 2, status: 'ACTIVE' },
      ],
    },
    {
      key: 'sp',
      style: { pk: 'sp', speciesUid: 'dog', name: '特殊', isMulti: 'Y', seq: 2, status: 'ACTIVE' },
      items: [
        { pk: 'bow', name: '蝴蝶結', seq: 1, status: 'ACTIVE' },
        { pk: 'paw', name: '腳底', seq: 2, status: 'ACTIVE' },
      ],
    },
  ] as Parameters<typeof fromStyleRows>[1];

  it('styles 陣列轉成每個部位的勾選：單選部位為單一值或 null，複選部位為陣列', () => {
    const rows = [
      { pk: 'r1', styleItemUid: '5mm' },
      { pk: 'r2', styleItemUid: 'paw' },
      { pk: 'r3', styleItemUid: 'bow' },
    ];

    expect(fromStyleRows(rows, sections)).toEqual({ len: '5mm', sp: ['bow', 'paw'] });
    expect(fromStyleRows([], sections)).toEqual({ len: null, sp: [] });
  });

  it('勾選轉回 styles 陣列；原本就有的選項沿用既有列的 pk', () => {
    const existing = [{ pk: 'r1', styleItemUid: '5mm' }];

    expect(toStyleRows({ len: '5mm', sp: ['paw'] }, existing)).toEqual([
      { pk: 'r1', styleItemUid: '5mm' },
      { styleItemUid: 'paw' },
    ]);
    expect(toStyleRows({ len: null, sp: [] }, existing)).toEqual([]);
  });
});

describe('itemUnitLabel（明細計價單位顯示）', () => {
  it('MINUTE、HOUR 顯示「每 N 單位」；PART 只顯示「部位」；固定價（unit 為空）顯示空字串', () => {
    expect(itemUnitLabel('MINUTE', 10)).toBe('每 10 分鐘');
    expect(itemUnitLabel('HOUR', 1)).toBe('每 1 小時');
    expect(itemUnitLabel('PART', 1)).toBe('部位');
    expect(itemUnitLabel(null, null)).toBe('');
    expect(itemUnitLabel(undefined, undefined)).toBe('');
  });

  it('MINUTE、HOUR 的 unitQty 為空時只顯示單位名稱，不帶「每 」', () => {
    expect(itemUnitLabel('MINUTE', null)).toBe('分鐘');
    expect(itemUnitLabel('HOUR', undefined)).toBe('小時');
  });
});

describe('formatDate（日期顯示）', () => {
  it('取日期部分並以斜線分隔', () => {
    expect(formatDate('2026-11-13')).toBe('2026/11/13');
    expect(formatDate('2026-11-13T10:30:00')).toBe('2026/11/13');
  });

  it('空值顯示空字串', () => {
    expect(formatDate(null)).toBe('');
    expect(formatDate(undefined)).toBe('');
  });
});
