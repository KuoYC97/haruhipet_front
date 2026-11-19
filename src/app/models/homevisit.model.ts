import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';

export type HomevisitStatus = 'ACTIVE' | 'INACTIVE';

export interface HomevisitEntity {
  pk?: string;
  kmMin: number;
  kmMax: number;
  fee: number;
  status: HomevisitStatus;
  ver?: number;
}

/** 距離下限不可大於上限 */
export function kmRangeValidator(group: AbstractControl): ValidationErrors | null {
  const min = group.get('kmMin')?.value as number | null;
  const max = group.get('kmMax')?.value as number | null;
  return min !== null && max !== null && min > max ? { kmRange: true } : null;
}

export function homevisitFormGroup(fb: FormBuilder) {
  return fb.group(
    {
      pk: [null as string | null],
      kmMin: [null as number | null, [Validators.required, Validators.min(0), Validators.max(9999.9)]],
      kmMax: [null as number | null, [Validators.required, Validators.min(0), Validators.max(9999.9)]],
      fee: [null as number | null, [Validators.required, Validators.min(0.01)]],
      status: [null as HomevisitStatus | null, Validators.required],
      ver: [null as number | null],
    },
    { validators: kmRangeValidator },
  );
}
