import { AppointmentEntity, findOverlaps } from './appointment.model';

/** 測試用預約：只填時段比對需要的欄位 */
function appt(pk: string | undefined, apptTime: string, estMin: number | null, status = 'BOOKED'): AppointmentEntity {
  return {
    pk,
    petUid: 'pet-1',
    apptDate: '2026-10-12',
    apptTime,
    estMin,
    svcPlace: 'S',
    status,
  } as AppointmentEntity;
}

describe('findOverlaps（C-7 時段重疊提醒）', () => {
  it('時段有交集才算重疊；剛好接續（結束時間 = 開始時間）不算', () => {
    const target = appt(undefined, '10:00', 60); // 10:00～11:00
    const sameDay = [
      appt('a', '09:00', 60), // 09:00～10:00 接續，不算
      appt('b', '10:30', 30), // 10:30～11:00 包含在內
      appt('c', '09:30', 45), // 09:30～10:15 跨入
      appt('d', '11:00', 30), // 11:00～11:30 接續，不算
    ];

    expect(findOverlaps(target, sameDay).map((a) => a.pk)).toEqual(['b', 'c']);
  });

  it('取消（CANCELLED）、未到（NO_SHOW）的預約不列入比對', () => {
    const target = appt(undefined, '10:00', 60);
    const sameDay = [
      appt('a', '10:15', 30, 'CANCELLED'),
      appt('b', '10:15', 30, 'NO_SHOW'),
      appt('c', '10:15', 30, 'ARRIVED'),
    ];

    expect(findOverlaps(target, sameDay).map((a) => a.pk)).toEqual(['c']);
  });

  it('estMin 為空的其他預約不列入比對', () => {
    const target = appt(undefined, '10:00', 60);

    expect(findOverlaps(target, [appt('a', '10:15', null)])).toEqual([]);
  });

  it('要存檔的這筆 estMin 為空時，完全不比對', () => {
    const target = appt(undefined, '10:00', null);

    expect(findOverlaps(target, [appt('a', '09:30', 60)])).toEqual([]);
  });

  it('編輯既有預約時，當天清單裡的自己（同 pk）不算重疊', () => {
    const target = appt('self', '10:00', 60);
    const sameDay = [appt('self', '09:00', 120), appt('b', '10:30', 30)];

    expect(findOverlaps(target, sameDay).map((a) => a.pk)).toEqual(['b']);
  });
});
