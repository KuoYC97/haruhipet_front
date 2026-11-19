import { MenuEntity } from './menu.model';

/**
 * menu 模組跨 spec 檔共用的測試 fixture：只填測試關心的欄位，其餘給不影響判斷的預設值。
 * 供 main.component.spec.ts、menuedit.component.spec.ts 等共用，避免各自重複定義而漂移。
 */
export function menuRow(row: Partial<MenuEntity> & Pick<MenuEntity, 'nodeId'>): MenuEntity {
  return {
    pk: row.pk,
    nodeId: row.nodeId,
    label: row.label ?? row.nodeId,
    icon: row.icon ?? 'folder',
    parentId: row.parentId ?? null,
    path: row.path ?? null,
    type: row.type ?? null,
    seq: row.seq ?? 0,
    status: row.status ?? 'ACTIVE',
  };
}
