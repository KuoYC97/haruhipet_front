import { FormBuilder, Validators } from '@angular/forms';

export type CodeStatus = 'ACTIVE' | 'INACTIVE';

export interface CodeEntity {
  pk?: string;
  codeId: string;
  name: string;
  status: CodeStatus;
  items?: CodeItemEntity[];
  ver?: number;
}

export interface CodeItemEntity {
  pk?: string;
  codeItemId: string;
  name: string;
  seq?: number;
  status: CodeStatus;
}

export function codeFormGroup(fb: FormBuilder) {
  return fb.group({
    pk: [null as string | null],
    codeId: [null as string | null, Validators.required],
    name: [null as string | null, Validators.required],
    status: [null as CodeStatus | null, Validators.required],
    items: fb.array([]),
    ver: [null as number | null],
  });
}
