import { FormBuilder, Validators } from '@angular/forms';
import { MemberEntity } from './member.model';

export type PetStatus = 'ACTIVE' | 'INACTIVE';
export type YesNo = 'Y' | 'N';

export interface PetSpeciesRef {
  pk: string;
  speciesId: string;
  name: string;
}

export interface PetVarietyRef {
  pk: string;
  name: string;
}

export interface PetEntity {
  pk?: string;
  petId?: string;
  name: string;
  member: MemberEntity;
  speciesUid: string;
  varietyUid?: string | null;
  coattypeUid?: string | null;
  sizeUid?: string | null;
  birthday?: string | null;
  kilogram?: number | null;
  sex: string;
  isWafer: YesNo;
  microchipNo?: string | null;
  isAlone: YesNo;
  isNeutered: YesNo;
  rmk?: string | null;
  status: PetStatus;
  species?: PetSpeciesRef;
  variety?: PetVarietyRef | null;
  ver?: number;
}

export function petFormGroup(fb: FormBuilder) {
  return fb.group({
    pk: [null as string | null],
    petId: [null as string | null],
    name: [null as string | null, Validators.required],
    member: [null as MemberEntity | null, Validators.required],
    speciesUid: [null as string | null, Validators.required],
    varietyUid: [null as string | null],
    coattypeUid: [null as string | null],
    sizeUid: [null as string | null],
    birthday: [null as string | null],
    kilogram: [null as number | null],
    sex: [null as string | null, Validators.required],
    isWafer: [null as YesNo | null, Validators.required],
    microchipNo: [null as string | null],
    isAlone: [null as YesNo | null, Validators.required],
    isNeutered: [null as YesNo | null, Validators.required],
    rmk: [null as string | null],
    status: [null as PetStatus | null, Validators.required],
    ver: [null as number | null],
  });
}
