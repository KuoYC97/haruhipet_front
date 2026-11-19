import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';

export type BasicsvcStatus = 'ACTIVE' | 'INACTIVE';

export interface BasicsvcSpeciesRef {
  pk: string;
  name: string;
}

export interface BasicsvcEntity {
  pk?: string;
  basicsvcId?: string;
  name: string;
  speciesUid: string;
  status: BasicsvcStatus;
  species?: BasicsvcSpeciesRef;
  prices?: BasicsvcPriceEntity[];
  ver?: number;
}

export interface BasicsvcPriceEntity {
  pk?: string;
  coattypeUid: string;
  weightMin: number;
  weightMax: number;
  price: number;
}

export function basicsvcFormGroup(fb: FormBuilder) {
  return fb.group({
    pk: [null as string | null],
    basicsvcId: [null as string | null],
    name: [null as string | null, Validators.required],
    speciesUid: [null as string | null, Validators.required],
    status: [null as BasicsvcStatus | null, Validators.required],
    prices: fb.array([]),
    ver: [null as number | null],
  });
}

/** 體重下限不可大於上限 */
export function weightRangeValidator(group: AbstractControl): ValidationErrors | null {
  const min = group.get('weightMin')?.value as number | null;
  const max = group.get('weightMax')?.value as number | null;
  return min !== null && max !== null && min > max ? { weightRange: true } : null;
}

export function basicsvcPriceFormGroup(fb: FormBuilder, data?: BasicsvcPriceEntity) {
  return fb.nonNullable.group(
    {
      pk: [data?.pk ?? null],
      coattypeUid: [data?.coattypeUid ?? null, Validators.required],
      weightMin: [data?.weightMin ?? null, Validators.required],
      weightMax: [data?.weightMax ?? null, Validators.required],
      price: [data?.price ?? null, [Validators.required, Validators.min(0.01)]],
    },
    { validators: weightRangeValidator },
  );
}
