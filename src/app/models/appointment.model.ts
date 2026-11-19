import { FormBuilder, Validators } from '@angular/forms';

export type AppointmentStatus = 'BOOKED' | 'ARRIVED' | 'CANCELLED' | 'NO_SHOW';
export type SvcPlace = 'S' | 'H';
export type AppointmentSvcType = 'BASIC' | 'EXTRA';

/** 預約帶出的毛孩摘要（唯讀，存檔以 petUid 為準） */
export interface AppointmentPetRef {
  pk: string;
  petId?: string;
  name: string;
  speciesUid: string;
  member?: { pk?: string; name: string; address?: string | null };
  species?: { pk?: string; name: string };
  variety?: { pk?: string; name: string } | null;
}

/** 服務項目帶出的服務摘要（唯讀，存檔以 basicsvcUid／extrasvcUid 為準） */
export interface AppointmentSvcRef {
  pk: string;
  name: string;
  speciesUid?: string;
}

export interface AppointmentItemEntity {
  pk?: string;
  svcType: AppointmentSvcType;
  basicsvcUid?: string | null;
  extrasvcUid?: string | null;
  basicsvc?: AppointmentSvcRef | null;
  extrasvc?: AppointmentSvcRef | null;
}

export interface AppointmentEntity {
  pk?: string;
  appointmentId?: string;
  petUid: string;
  pet?: AppointmentPetRef;
  apptDate: string;
  apptTime: string;
  estMin?: number | null;
  svcPlace: SvcPlace;
  address?: string | null;
  km?: number | null;
  status: AppointmentStatus;
  rmk?: string | null;
  items?: AppointmentItemEntity[];
  ver?: number;
}

export function appointmentFormGroup(fb: FormBuilder) {
  return fb.group({
    pk: [null as string | null],
    appointmentId: [null as string | null],
    petUid: [null as string | null, Validators.required],
    pet: [null as AppointmentPetRef | null],
    apptDate: [null as string | null, Validators.required],
    apptTime: [null as string | null, Validators.required],
    estMin: [null as number | null],
    svcPlace: [null as SvcPlace | null, Validators.required],
    address: [null as string | null],
    km: [null as number | null],
    status: [null as AppointmentStatus | null],
    rmk: [null as string | null],
    items: fb.array([]),
    ver: [null as number | null],
  });
}

export const APPOINTMENT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  BOOKED: '已預約',
  ARRIVED: '已到店',
  CANCELLED: '取消',
  NO_SHOW: '未到',
};

export const SVC_PLACE_LABEL: Record<SvcPlace, string> = { S: '到店', H: '到府' };

export const SVC_TYPE_LABEL: Record<AppointmentSvcType, string> = { BASIC: '基本服務', EXTRA: '加價服務' };

/** 服務項目的服務名稱（基本或加價） */
export function itemSvcName(item: AppointmentItemEntity): string {
  return (item.svcType === 'BASIC' ? item.basicsvc?.name : item.extrasvc?.name) ?? '';
}

/** 不列入時段比對的狀態 */
const INACTIVE_STATUSES: AppointmentStatus[] = ['CANCELLED', 'NO_SHOW'];

/** "HH:mm" → 當日分鐘數 */
function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/**
 * C-7 時段重疊提醒：回傳 sameDay 中與 target 時段（預約時間起算 estMin 分鐘）重疊的預約。
 * 取消、未到、estMin 為空的預約與 target 自己（同 pk）不列入；target 本身 estMin 為空時不比對。
 */
export function findOverlaps(target: AppointmentEntity, sameDay: AppointmentEntity[]): AppointmentEntity[] {
  if (target.estMin == null) return [];
  const start = toMinutes(target.apptTime);
  const end = start + target.estMin;
  return sameDay.filter((other) => {
    if (target.pk && other.pk === target.pk) return false;
    if (other.estMin == null || INACTIVE_STATUSES.includes(other.status)) return false;
    const otherStart = toMinutes(other.apptTime);
    return start < otherStart + other.estMin && otherStart < end;
  });
}
