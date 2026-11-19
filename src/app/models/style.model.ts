import { FormBuilder, Validators } from '@angular/forms';

export type StyleStatus = 'ACTIVE' | 'INACTIVE';
export type StyleIsMulti = 'Y' | 'N';

export interface StyleSpeciesRef {
  pk: string;
  name: string;
}

export interface StyleEntity {
  pk?: string;
  speciesUid: string;
  name: string;
  isMulti: StyleIsMulti;
  seq: number;
  status: StyleStatus;
  species?: StyleSpeciesRef;
  items?: StyleItemEntity[];
  ver?: number;
}

export interface StyleItemEntity {
  pk?: string;
  name: string;
  seq: number;
  status: StyleStatus;
}

export function styleFormGroup(fb: FormBuilder) {
  return fb.group({
    pk: [null as string | null],
    speciesUid: [null as string | null, Validators.required],
    name: [null as string | null, Validators.required],
    isMulti: [null as StyleIsMulti | null, Validators.required],
    seq: [null as number | null, Validators.required],
    status: [null as StyleStatus | null, Validators.required],
    items: fb.array([]),
    ver: [null as number | null],
  });
}

export function styleItemFormGroup(fb: FormBuilder, data?: StyleItemEntity) {
  return fb.nonNullable.group({
    pk: [data?.pk ?? null],
    name: [data?.name ?? null, Validators.required],
    seq: [data?.seq ?? 0, Validators.required],
    status: [data?.status ?? ('ACTIVE' satisfies StyleStatus), Validators.required],
  });
}
