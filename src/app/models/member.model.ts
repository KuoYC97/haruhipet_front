import { FormBuilder, Validators } from '@angular/forms';

export type MemberStatus = 'ACTIVE' | 'INACTIVE';

export interface MemberEntity {
  pk?: string;
  memberId?: string;
  name: string;
  birthday?: string;
  identityNo?: string;
  phone?: string;
  mobilePhone: string;
  address?: string;
  rmk?: string;
  status: MemberStatus;
  emrs?: MemberEmrEntity[];
  ver?: number;
}

export interface MemberEmrEntity {
  pk?: string;
  name: string;
  mobilePhone: string;
}

export function memberFormGroup(fb: FormBuilder) {
  return fb.group({
    pk: [null as string | null],
    memberId: [null as string | null],
    name: [null as string | null, Validators.required],
    birthday: [null as string | null],
    identityNo: [null as string | null, [Validators.minLength(10), Validators.maxLength(10)]],
    phone: [null as string | null],
    mobilePhone: [null as string | null, Validators.required],
    address: [null as string | null],
    rmk: [null as string | null],
    status: [null as MemberStatus | null, Validators.required],
    emrs: fb.array([]),
    ver: [null as number | null],
  });
}
