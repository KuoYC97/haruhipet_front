/** 下拉選項（pet.md C-3）：啟用項目，另加目前已選的那一項（即使已停用）。 */
export function selectableOptions(
  items: { pk?: string; name: string; status: string }[],
  currentPk: string | null,
): { label: string; value: string }[] {
  return items
    .filter((i) => i.status === 'ACTIVE' || i.pk === currentPk)
    .map((i) => ({ label: i.name, value: i.pk as string }));
}
