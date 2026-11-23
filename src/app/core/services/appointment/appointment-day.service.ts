import { Injectable, inject } from '@angular/core';
import { Apollo, gql } from 'apollo-angular';
import { Observable, map } from 'rxjs';
import { AppointmentEntity } from '../../../models/appointment.model';

/** 某日全部預約（GraphQL `appointmentsOfDay`，不分頁），依預約時間排序。欄位與預約查詢頁的列表查詢相同，需同步。 */
const APPOINTMENTS_OF_DAY_QUERY = gql`
  query AppointmentsOfDay($apptDate: String!) {
    appointmentsOfDay(apptDate: $apptDate) {
      pk
      appointmentId
      petUid
      apptDate
      apptTime
      estMin
      svcPlace
      status
      pet {
        pk
        name
        member {
          pk
          name
        }
        species {
          pk
          name
        }
        variety {
          pk
          name
        }
      }
      items {
        pk
        svcType
        basicsvc {
          pk
          name
        }
        extrasvc {
          pk
          name
        }
      }
    }
  }
`;

/** 查某日全部預約：首頁行事曆與預約存檔前的時段比對（appointment.md C-7）共用 */
@Injectable({ providedIn: 'root' })
export class AppointmentDayService {
  private apollo = inject(Apollo);

  /** `apptDate` 為 `yyyy-MM-dd` */
  ofDay(apptDate: string): Observable<AppointmentEntity[]> {
    return this.apollo
      .query<{ appointmentsOfDay: AppointmentEntity[] }>({
        query: APPOINTMENTS_OF_DAY_QUERY,
        variables: { apptDate },
        fetchPolicy: 'network-only',
      })
      .pipe(map((result) => result.data?.appointmentsOfDay ?? []));
  }
}
