import { FormBuilder, Validators } from '@angular/forms';

export type SpeciesStatus = 'ACTIVE' | 'INACTIVE';

export interface SpeciesEntity {
  pk?: string;
  speciesId: string;
  name: string;
  status: SpeciesStatus;
  sizes?: SpeciesSizeEntity[];
  varieties?: SpeciesVarietyEntity[];
  coats?: SpeciesCoatEntity[];
  ver?: number;
}

export interface SpeciesSizeEntity {
  pk?: string;
  name: string;
  weightMin: number;
  status: SpeciesStatus;
}

export interface SpeciesVarietyEntity {
  pk?: string;
  name: string;
  fee?: number | null;
  coattypeUid?: string | null;
  status: SpeciesStatus;
}

export interface SpeciesCoatEntity {
  pk?: string;
  name: string;
  status: SpeciesStatus;
}

export function speciesFormGroup(fb: FormBuilder) {
  return fb.group({
    pk: [null as string | null],
    speciesId: [null as string | null, Validators.required],
    name: [null as string | null, Validators.required],
    status: [null as SpeciesStatus | null, Validators.required],
    sizes: fb.array([]),
    varieties: fb.array([]),
    coats: fb.array([]),
    ver: [null as number | null],
  });
}

export function speciesSizeFormGroup(fb: FormBuilder, data?: SpeciesSizeEntity) {
  return fb.nonNullable.group({
    pk: [data?.pk ?? null],
    name: [data?.name ?? null, Validators.required],
    weightMin: [data?.weightMin ?? null, Validators.required],
    status: [data?.status ?? ('ACTIVE' satisfies SpeciesStatus), Validators.required],
  });
}

export function speciesVarietyFormGroup(fb: FormBuilder, data?: SpeciesVarietyEntity) {
  return fb.nonNullable.group({
    pk: [data?.pk ?? null],
    name: [data?.name ?? null, Validators.required],
    fee: [data?.fee ?? null, Validators.min(0.01)],
    coattypeUid: [data?.coattypeUid ?? null],
    status: [data?.status ?? ('ACTIVE' satisfies SpeciesStatus), Validators.required],
  });
}

export function speciesCoatFormGroup(fb: FormBuilder, data?: SpeciesCoatEntity) {
  return fb.nonNullable.group({
    pk: [data?.pk ?? null],
    name: [data?.name ?? null, Validators.required],
    status: [data?.status ?? ('ACTIVE' satisfies SpeciesStatus), Validators.required],
  });
}
