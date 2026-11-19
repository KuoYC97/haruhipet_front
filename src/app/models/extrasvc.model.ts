import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';

export type ExtrasvcStatus = 'ACTIVE' | 'INACTIVE';
export type ExtrasvcUnit = 'MINUTE' | 'HOUR' | 'PART';

export const EXTRASVC_UNIT_LABELS: Record<ExtrasvcUnit, string> = {
  MINUTE: '分鐘',
  HOUR: '小時',
  PART: '部位',
};

export interface ExtrasvcSpeciesRef {
  pk: string;
  name: string;
}

export interface ExtrasvcEntity {
  pk?: string;
  extrasvcId?: string;
  name: string;
  speciesUid: string;
  status: ExtrasvcStatus;
  species?: ExtrasvcSpeciesRef;
  prices?: ExtrasvcPriceEntity[];
  ver?: number;
}

export interface ExtrasvcPriceEntity {
  pk?: string;
  sizeUid?: string | null;
  coattypeUid?: string | null;
  unit?: ExtrasvcUnit | null;
  unitQty?: number | null;
  price: number;
}

export function extrasvcFormGroup(fb: FormBuilder) {
  return fb.group({
    pk: [null as string | null],
    extrasvcId: [null as string | null],
    name: [null as string | null, Validators.required],
    speciesUid: [null as string | null, Validators.required],
    status: [null as ExtrasvcStatus | null, Validators.required],
    prices: fb.array([]),
    ver: [null as number | null],
  });
}

/** 計價單位有值時，單位量必填且大於 0 */
export function unitQtyValidator(group: AbstractControl): ValidationErrors | null {
  const unit = group.get('unit')?.value as ExtrasvcUnit | null;
  const qty = group.get('unitQty')?.value as number | null;
  return unit && (qty === null || qty <= 0) ? { unitQty: true } : null;
}

export function extrasvcPriceFormGroup(fb: FormBuilder, data?: ExtrasvcPriceEntity) {
  return fb.nonNullable.group(
    {
      pk: [data?.pk ?? null],
      sizeUid: [data?.sizeUid ?? null],
      coattypeUid: [data?.coattypeUid ?? null],
      unit: [data?.unit ?? null],
      unitQty: [data?.unitQty ?? null],
      price: [data?.price ?? null, [Validators.required, Validators.min(0.01)]],
    },
    { validators: unitQtyValidator },
  );
}
